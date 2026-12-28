#include "promenade.h"
#ifdef __ANDROID__
#include <android/native_window.h>
#ifndef VK_USE_PLATFORM_ANDROID_KHR
#define VK_USE_PLATFORM_ANDROID_KHR
#endif
#endif
#include <vulkan/vulkan.h>
#include <algorithm>
#include <cmath>
#include <cstring>
#include <new>

// Vulkan 1.0, Android presentation or synchronous RGBA readback. One owner per
// WebView. The render worker never shares handles or staging memory with JS.
namespace {
#include "promenade_shaders.inc"

#define CHECK_VK(call) do { if ((call) != VK_SUCCESS) return false; } while (0)
#define VK_INFO(type, name, suffix) type name{}; name.sType = VK_STRUCTURE_TYPE_##suffix
constexpr VkFormat COLOR = VK_FORMAT_R8G8B8A8_UNORM;
constexpr uint32_t MAX_TEXTURE = 2048;
constexpr uint32_t TRIANGLE = 3 * 9 * sizeof(float);
constexpr uint32_t KEEP = UINT32_MAX;
constexpr uint32_t PATCHES = 0x80000000u;
constexpr uint32_t WALL_BYTES = 4 + 6*6*4;
constexpr uint32_t MAX_FRAME_PIXELS = 2400000;
constexpr uint32_t MAX_VERTICES_BYTES = 64u << 20;
constexpr uint32_t MAX_DYNAMIC_BYTES = 8u << 20;
constexpr VkSampleCountFlagBits AA = VK_SAMPLE_COUNT_4_BIT;

struct Buffer {
    VkBuffer handle{};
    VkDeviceMemory memory{};
    void* cpu{};
    size_t capacity{};
    void release(VkDevice device) {
        if (cpu) vkUnmapMemory(device, memory);
        if (handle) vkDestroyBuffer(device, handle, nullptr);
        if (memory) vkFreeMemory(device, memory, nullptr);
        *this = {};
    }
};

struct Image {
    VkImage handle{};
    VkDeviceMemory memory{};
    VkImageView view{};
    uint32_t w{}, h{}, levels{};
    void release(VkDevice device) {
        if (view) vkDestroyImageView(device, view, nullptr);
        if (handle) vkDestroyImage(device, handle, nullptr);
        if (memory) vkFreeMemory(device, memory, nullptr);
        *this = {};
    }
};

// Exact std140 layout shared by both stages. The public packet uses tightly
// packed lights. Expand to vec4 here, without exposing C++ padding to JS.
struct Uniforms {
    float fixed[20];
    float lights[8][4];
};
static_assert(sizeof(Uniforms) == 208);

// Contiguous batches preserve the original draw order (including coplanar
// markings). Reject a batch only when its whole AABB lies outside at least
// one camera plane. Account for the largest possible wind displacement of
// the foliage in the batch; near and far clipping stay in the vertex shader.
struct Frustum {
    static constexpr uint32_t stride = 3 * 24;
    struct Box {
        float center[3], half[3], wind;
    };
    struct Plane {
        float x,y,z;
        bool outside(const Box& box, const float* eye, float wind) const {
            const float distance = x*(box.center[0]-eye[0]) + y*(box.center[1]-eye[1]) + z*(box.center[2]-eye[2]);
            const float radius = std::abs(x)*(box.half[0] + .86f*wind) +
                                std::abs(y)*(box.half[1] + .42f*wind) + std::abs(z)*box.half[2];
            return distance + radius < 0.f;
        }
    };
    Box* boxes{};
    Buffer indices{};
    ~Frustum() { delete[] boxes; }

    bool rebuild(const uint8_t* src, uint32_t vertices) {
        delete[] boxes;
        boxes = new (std::nothrow) Box[(vertices+stride-1)/stride];
        if (!boxes) return false;
        for (uint32_t i = 0; i < vertices; i += stride) {
            float lo[3]{}, hi[3]{};
            float wind = 0;
            uint32_t end = std::min(vertices, i+stride);
            for (uint32_t j = i; j < end; j++) {
                float v[9];
                std::memcpy(v, src+j*36, sizeof(v));
                for (int k = 0; k < 3; k++) {
                    if (i == j || v[k] < lo[k]) lo[k] = v[k];
                    if (i == j || v[k] > hi[k]) hi[k] = v[k];
                }
                if (v[8] == 0.f && v[6] < 0.f) wind = std::max(wind, -v[6]);
            }
            auto& box = boxes[i/stride];
            for (int k = 0; k < 3; k++) {
                box.center[k] = (lo[k]+hi[k])*.5f;
                box.half[k] = (hi[k]-lo[k])*.5f + .025f;
            }
            box.wind = wind;
        }
        return true;
    }

    uint32_t filter(const float* frame, uint32_t vertices) const {
        const float ca=frame[6], sa=frame[7], cp=frame[8], sp=frame[9], fx=frame[10], fy=frame[11];
        const Plane planes[] = {
            {sa*cp+ca*fx, -ca*cp+sa*fx, sp},
            {sa*cp-ca*fx, -ca*cp-sa*fx, sp},
            {sa*(cp-sp*fy), -ca*(cp-sp*fy), sp+cp*fy},
            {sa*(cp+sp*fy), -ca*(cp+sp*fy), sp-cp*fy}
        };
        auto* out = static_cast<uint32_t*>(indices.cpu);
        uint32_t n = 0;
        for (uint32_t i = 0; i < vertices; i += stride) {
            const Box& box = boxes[i/stride];
            bool outside = false;
            for (auto& plane : planes) {
                if (plane.outside(box, frame+2, std::abs(frame[13])*box.wind)) {
                    outside = true;
                    break;
                }
            }
            if (!outside) {
                const uint32_t end = std::min(vertices, i+stride);
                for (uint32_t j = i; j < end; j++) out[n++] = j;
            }
        }
        return n;
    }
};

struct Renderer {
    Frustum frustum{};
    VkInstance instance{};
    VkPhysicalDevice gpu{};
    VkPhysicalDeviceProperties props{};
    VkPhysicalDeviceMemoryProperties mem{};
    VkDevice device{};
    VkQueue queue{};
    VkCommandPool pool{};
    VkCommandBuffer cmd{};
    VkFence fence{};
    VkDescriptorSetLayout setLayout{};
    VkDescriptorPool descriptors{};
    VkDescriptorSet set{};
    VkPipelineLayout layout{};
    VkRenderPass pass{};
    VkPipeline opaque{}, glass{};
    VkShaderModule vs{}, fs{};
    VkFormat zFormat{};
    VkSampler sampler{};
    VkFramebuffer framebuffer{};
    Buffer vertices[2], dynamic, uniforms, upload, readback;
    Image maps[6], color, depth, resolved;
    uint32_t count[2]{};
    bool ready = false;
    bool valid = true;

#ifdef __ANDROID__
#include "promenade_surface.inc"
#endif

    void releaseTargets() {
#ifdef __ANDROID__
        releaseFrames();
#endif
        if (framebuffer) vkDestroyFramebuffer(device, framebuffer, nullptr);
        framebuffer = {};
        color.release(device);
        depth.release(device);
        resolved.release(device);
        readback.release(device);
    }

    ~Renderer() {
        if (device) {
            vkDeviceWaitIdle(device);
#ifdef __ANDROID__
            releaseWindow();
#endif
            if (pool) vkDestroyCommandPool(device, pool, nullptr);
            if (fence) vkDestroyFence(device, fence, nullptr);
            releaseTargets();
            if (opaque) vkDestroyPipeline(device, opaque, nullptr);
            if (glass) vkDestroyPipeline(device, glass, nullptr);
            if (pass) vkDestroyRenderPass(device, pass, nullptr);
            if (vs) vkDestroyShaderModule(device, vs, nullptr);
            if (fs) vkDestroyShaderModule(device, fs, nullptr);
            if (layout) vkDestroyPipelineLayout(device, layout, nullptr);
            if (descriptors) vkDestroyDescriptorPool(device, descriptors, nullptr);
            if (setLayout) vkDestroyDescriptorSetLayout(device, setLayout, nullptr);
            if (sampler) vkDestroySampler(device, sampler, nullptr);
            for (auto& m : maps) m.release(device);
            for (auto& b : vertices) b.release(device);
            frustum.indices.release(device);
            dynamic.release(device);
            uniforms.release(device);
            upload.release(device);
            vkDestroyDevice(device, nullptr);
        }
        if (instance) vkDestroyInstance(instance, nullptr);
    }

    bool initialize() {
        VK_INFO(VkInstanceCreateInfo, ic, INSTANCE_CREATE_INFO);
        VkApplicationInfo app{};
        app.sType = VK_STRUCTURE_TYPE_APPLICATION_INFO;
        app.pApplicationName = "Angers Loire Carte";
        app.pEngineName = "ALC-promenade";
        app.apiVersion = VK_API_VERSION_1_0;
        ic.pApplicationInfo = &app;
#ifdef __ANDROID__
        const char* instanceExtensions[] = {VK_KHR_SURFACE_EXTENSION_NAME, VK_KHR_ANDROID_SURFACE_EXTENSION_NAME};
        ic.enabledExtensionCount = 2;
        ic.ppEnabledExtensionNames = instanceExtensions;
#endif
        CHECK_VK(vkCreateInstance(&ic, nullptr, &instance));
        uint32_t n = 0;
        CHECK_VK(vkEnumeratePhysicalDevices(instance, &n, nullptr));
        n=std::min(n,8u);
        VkPhysicalDevice devices[8]{};
        VkResult result = vkEnumeratePhysicalDevices(instance, &n, devices);
        if (result != VK_SUCCESS && result != VK_INCOMPLETE) return false;
        uint32_t family = 0;
        for (uint32_t i = 0; i < n && !gpu; i++) {
            uint32_t nf = 0;
            vkGetPhysicalDeviceQueueFamilyProperties(devices[i], &nf, nullptr);
            nf=std::min(nf,32u);
            VkQueueFamilyProperties families[32]{};
            vkGetPhysicalDeviceQueueFamilyProperties(devices[i], &nf, families);
            for (uint32_t j = 0; j < nf; j++) {
                if (families[j].queueFlags & VK_QUEUE_GRAPHICS_BIT) {
                    family = j;
                    gpu = devices[i];
                    break;
                }
            }
        }
        if (!gpu) return false;
        vkGetPhysicalDeviceMemoryProperties(gpu, &mem);
        vkGetPhysicalDeviceProperties(gpu, &props);
        const auto& limits = props.limits;
        if (!(limits.framebufferColorSampleCounts & limits.framebufferDepthSampleCounts & AA)
            || limits.maxImageDimension2D < MAX_TEXTURE) return false;
        VkFormatProperties format{};
        vkGetPhysicalDeviceFormatProperties(gpu, COLOR, &format);
        constexpr VkFormatFeatureFlags need = VK_FORMAT_FEATURE_BLIT_SRC_BIT |
            VK_FORMAT_FEATURE_BLIT_DST_BIT | VK_FORMAT_FEATURE_SAMPLED_IMAGE_FILTER_LINEAR_BIT |
            VK_FORMAT_FEATURE_COLOR_ATTACHMENT_BLEND_BIT;
        if ((format.optimalTilingFeatures & need) != need) return false;
        const VkFormat candidates[] = {VK_FORMAT_X8_D24_UNORM_PACK32, VK_FORMAT_D24_UNORM_S8_UINT, VK_FORMAT_D32_SFLOAT};
        for (VkFormat f : candidates) {
            VkImageFormatProperties caps{};
            if (vkGetPhysicalDeviceImageFormatProperties(gpu, f, VK_IMAGE_TYPE_2D, VK_IMAGE_TILING_OPTIMAL,
                VK_IMAGE_USAGE_DEPTH_STENCIL_ATTACHMENT_BIT, 0, &caps) == VK_SUCCESS && (caps.sampleCounts & AA)) {
                zFormat = f;
                break;
            }
        }
        if (!zFormat) return false;
        float priority = 1.f;
        VK_INFO(VkDeviceQueueCreateInfo, qi, DEVICE_QUEUE_CREATE_INFO);
        qi.queueFamilyIndex = family;
        qi.queueCount = 1;
        qi.pQueuePriorities = &priority;
        VkPhysicalDeviceFeatures supported{}, enabled{};
        vkGetPhysicalDeviceFeatures(gpu, &supported);
        enabled.samplerAnisotropy = supported.samplerAnisotropy;
        VK_INFO(VkDeviceCreateInfo, di, DEVICE_CREATE_INFO);
        di.queueCreateInfoCount = 1;
        di.pQueueCreateInfos = &qi;
        di.pEnabledFeatures = &enabled;
#ifdef __ANDROID__
        queueFamily = family;
        const char* swapchain = VK_KHR_SWAPCHAIN_EXTENSION_NAME;
        di.enabledExtensionCount = 1;
        di.ppEnabledExtensionNames = &swapchain;
#endif
        CHECK_VK(vkCreateDevice(gpu, &di, nullptr, &device));
        vkGetDeviceQueue(device, family, 0, &queue);
        VK_INFO(VkCommandPoolCreateInfo, pi, COMMAND_POOL_CREATE_INFO);
        pi.queueFamilyIndex = family;
        pi.flags = VK_COMMAND_POOL_CREATE_TRANSIENT_BIT;
        CHECK_VK(vkCreateCommandPool(device, &pi, nullptr, &pool));
        VK_INFO(VkCommandBufferAllocateInfo, ci, COMMAND_BUFFER_ALLOCATE_INFO);
        ci.commandPool = pool;
        ci.commandBufferCount = 1;
        ci.level = VK_COMMAND_BUFFER_LEVEL_PRIMARY;
        CHECK_VK(vkAllocateCommandBuffers(device, &ci, &cmd));
        VK_INFO(VkFenceCreateInfo, fi, FENCE_CREATE_INFO);
        CHECK_VK(vkCreateFence(device, &fi, nullptr, &fence));
        VK_INFO(VkSamplerCreateInfo, si, SAMPLER_CREATE_INFO);
        si.magFilter = si.minFilter = VK_FILTER_LINEAR;
        si.mipmapMode = VK_SAMPLER_MIPMAP_MODE_LINEAR;
        si.addressModeU = si.addressModeV = si.addressModeW = VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE;
        si.anisotropyEnable = enabled.samplerAnisotropy;
        si.maxAnisotropy = std::min(8.f, limits.maxSamplerAnisotropy);
        si.maxLod = VK_LOD_CLAMP_NONE;
        CHECK_VK(vkCreateSampler(device, &si, nullptr, &sampler));
        return buffer(uniforms, sizeof(Uniforms), VK_BUFFER_USAGE_UNIFORM_BUFFER_BIT) &&
            layoutAndPass() && pipeline();
    }

    bool allocate(const VkMemoryRequirements& req, VkMemoryPropertyFlags required,
                  VkMemoryPropertyFlags preferred, VkDeviceMemory& out) {
        uint32_t type = UINT32_MAX;
        for (uint32_t i = 0; i < mem.memoryTypeCount; ++i) {
            auto flags = mem.memoryTypes[i].propertyFlags;
            if (!(req.memoryTypeBits & (1u << i)) || (flags & required) != required) continue;
            if (type == UINT32_MAX) type = i;
            if ((flags & preferred) == preferred) { type = i; break; }
        }
        if (type == UINT32_MAX) return false;
        VK_INFO(VkMemoryAllocateInfo, ai, MEMORY_ALLOCATE_INFO);
        ai.memoryTypeIndex = type;
        ai.allocationSize = req.size;
        CHECK_VK(vkAllocateMemory(device, &ai, nullptr, &out));
        return true;
    }

    bool buffer(Buffer& b, size_t bytes, VkBufferUsageFlags usage) {
        if (bytes <= b.capacity) return true;
        b.release(device);
        VK_INFO(VkBufferCreateInfo, ci, BUFFER_CREATE_INFO);
        ci.size = bytes;
        ci.usage = usage;
        CHECK_VK(vkCreateBuffer(device, &ci, nullptr, &b.handle));
        VkMemoryRequirements req{};
        vkGetBufferMemoryRequirements(device, b.handle, &req);
        VkMemoryPropertyFlags prefer = usage == VK_BUFFER_USAGE_TRANSFER_DST_BIT ?
            VK_MEMORY_PROPERTY_HOST_CACHED_BIT : VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT;
        if (!allocate(req, VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT | VK_MEMORY_PROPERTY_HOST_COHERENT_BIT, prefer, b.memory)) return false;
        CHECK_VK(vkBindBufferMemory(device, b.handle, b.memory, 0));
        CHECK_VK(vkMapMemory(device, b.memory, 0, VK_WHOLE_SIZE, 0, &b.cpu));
        b.capacity = bytes;
        return true;
    }

    bool image(Image& im, uint32_t w, uint32_t h, uint32_t levels, VkFormat fmt,
               VkImageUsageFlags usage, VkSampleCountFlagBits samples) {
        if (im.w == w && im.h == h && im.levels == levels) return true;
        im.release(device);
        VK_INFO(VkImageCreateInfo, ci, IMAGE_CREATE_INFO);
        ci.imageType = VK_IMAGE_TYPE_2D;
        ci.format = fmt;
        ci.extent = {w,h,1};
        ci.mipLevels = levels;
        ci.arrayLayers = 1;
        ci.samples = samples;
        ci.tiling = VK_IMAGE_TILING_OPTIMAL;
        ci.usage = usage;
        CHECK_VK(vkCreateImage(device, &ci, nullptr, &im.handle));
        VkMemoryRequirements req{};
        vkGetImageMemoryRequirements(device, im.handle, &req);
        // Prefer lazy tile-local storage on mobile for transient depth/MSAA.
        const VkMemoryPropertyFlags lazy = (usage & VK_IMAGE_USAGE_TRANSIENT_ATTACHMENT_BIT) ?
            VK_MEMORY_PROPERTY_LAZILY_ALLOCATED_BIT : 0;
        if (!allocate(req, VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT, lazy, im.memory)) return false;
        CHECK_VK(vkBindImageMemory(device, im.handle, im.memory, 0));
        VK_INFO(VkImageViewCreateInfo, vi, IMAGE_VIEW_CREATE_INFO);
        vi.image = im.handle;
        vi.format = fmt;
        vi.viewType = VK_IMAGE_VIEW_TYPE_2D;
        VkImageAspectFlags aspect = fmt == COLOR ? VK_IMAGE_ASPECT_COLOR_BIT : VK_IMAGE_ASPECT_DEPTH_BIT;
        vi.subresourceRange = {aspect,0,levels,0,1};
        CHECK_VK(vkCreateImageView(device, &vi, nullptr, &im.view));
        im.w = w;
        im.h = h;
        im.levels = levels;
        return true;
    }

    bool begin() {
        CHECK_VK(vkResetCommandPool(device, pool, 0));
        VK_INFO(VkCommandBufferBeginInfo, bi, COMMAND_BUFFER_BEGIN_INFO);
        bi.flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT;
        CHECK_VK(vkBeginCommandBuffer(cmd, &bi));
        return true;
    }

    bool submit() {
        CHECK_VK(vkEndCommandBuffer(cmd));
        VK_INFO(VkSubmitInfo, si, SUBMIT_INFO);
        si.commandBufferCount = 1;
        si.pCommandBuffers = &cmd;
        CHECK_VK(vkResetFences(device, 1, &fence));
        CHECK_VK(vkQueueSubmit(queue, 1, &si, fence));
        CHECK_VK(vkWaitForFences(device, 1, &fence, VK_TRUE, UINT64_MAX));
        return true;
    }

    bool layoutAndPass();
    bool pipeline();
    bool targets(uint32_t w, uint32_t h, bool direct);
    bool texture(Image& dst, const uint8_t* src, uint32_t w, uint32_t h);
    bool scene(const uint8_t* data, size_t bytes);
    bool draw(const uint8_t* data, size_t bytes, void* rgba, size_t size, bool display = false);
};

bool Renderer::layoutAndPass() {
    VkDescriptorSetLayoutBinding bindings[7]{};
    bindings[0] = {0, VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER, 1,
        VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT, nullptr};
    for (uint32_t i = 1; i < 7; i++)
        bindings[i] = {i, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 1, VK_SHADER_STAGE_FRAGMENT_BIT, nullptr};
    VK_INFO(VkDescriptorSetLayoutCreateInfo, li, DESCRIPTOR_SET_LAYOUT_CREATE_INFO);
    li.bindingCount = 7;
    li.pBindings = bindings;
    CHECK_VK(vkCreateDescriptorSetLayout(device, &li, nullptr, &setLayout));
    VK_INFO(VkPipelineLayoutCreateInfo, pi, PIPELINE_LAYOUT_CREATE_INFO);
    pi.setLayoutCount = 1;
    pi.pSetLayouts = &setLayout;
    CHECK_VK(vkCreatePipelineLayout(device, &pi, nullptr, &layout));
    VkDescriptorPoolSize sizes[] = {{VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER, 1},
                                    {VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 6}};
    VK_INFO(VkDescriptorPoolCreateInfo, di, DESCRIPTOR_POOL_CREATE_INFO);
    di.maxSets = 1;
    di.poolSizeCount = 2;
    di.pPoolSizes = sizes;
    CHECK_VK(vkCreateDescriptorPool(device, &di, nullptr, &descriptors));
    VK_INFO(VkDescriptorSetAllocateInfo, ai, DESCRIPTOR_SET_ALLOCATE_INFO);
    ai.descriptorPool = descriptors;
    ai.descriptorSetCount = 1;
    ai.pSetLayouts = &setLayout;
    CHECK_VK(vkAllocateDescriptorSets(device, &ai, &set));

    VkAttachmentDescription attachments[3]{};
    for (int i = 0; i < 3; i++) {
        auto& a = attachments[i];
        a.format = i == 1 ? zFormat : COLOR;
        a.samples = i == 2 ? VK_SAMPLE_COUNT_1_BIT : AA;
        a.loadOp = i == 2 ? VK_ATTACHMENT_LOAD_OP_DONT_CARE : VK_ATTACHMENT_LOAD_OP_CLEAR;
        a.storeOp = i == 2 ? VK_ATTACHMENT_STORE_OP_STORE : VK_ATTACHMENT_STORE_OP_DONT_CARE;
        a.stencilLoadOp = VK_ATTACHMENT_LOAD_OP_DONT_CARE;
        a.stencilStoreOp = VK_ATTACHMENT_STORE_OP_DONT_CARE;
        a.initialLayout = VK_IMAGE_LAYOUT_UNDEFINED;
        a.finalLayout = i == 2 ? VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL :
            i == 1 ? VK_IMAGE_LAYOUT_DEPTH_STENCIL_ATTACHMENT_OPTIMAL : VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL;
    }
    const VkAttachmentReference rgba{0, VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL};
    const VkAttachmentReference z{1, VK_IMAGE_LAYOUT_DEPTH_STENCIL_ATTACHMENT_OPTIMAL};
    const VkAttachmentReference resolve{2, VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL};
    VkSubpassDescription sub{};
    sub.pipelineBindPoint = VK_PIPELINE_BIND_POINT_GRAPHICS;
    sub.colorAttachmentCount = 1;
    sub.pColorAttachments = &rgba;
    sub.pDepthStencilAttachment = &z;
    sub.pResolveAttachments = &resolve;
    VkSubpassDependency transfer{};
    transfer.srcSubpass = 0;
    transfer.dstSubpass = VK_SUBPASS_EXTERNAL;
    transfer.srcStageMask = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    transfer.dstStageMask = VK_PIPELINE_STAGE_TRANSFER_BIT;
    transfer.srcAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    transfer.dstAccessMask = VK_ACCESS_TRANSFER_READ_BIT;
    VK_INFO(VkRenderPassCreateInfo, ri, RENDER_PASS_CREATE_INFO);
    ri.attachmentCount = 3;
    ri.pAttachments = attachments;
    ri.subpassCount = 1;
    ri.pSubpasses = &sub;
    ri.dependencyCount = 1;
    ri.pDependencies = &transfer;
    CHECK_VK(vkCreateRenderPass(device, &ri, nullptr, &pass));
    return true;
}

bool Renderer::pipeline() {
    VK_INFO(VkShaderModuleCreateInfo, module, SHADER_MODULE_CREATE_INFO);
    module.codeSize = sizeof(vertSPV);
    module.pCode = vertSPV;
    CHECK_VK(vkCreateShaderModule(device, &module, nullptr, &vs));
    module.codeSize = sizeof(fragSPV);
    module.pCode = fragSPV;
    CHECK_VK(vkCreateShaderModule(device, &module, nullptr, &fs));
    VkPipelineShaderStageCreateInfo stages[2]{};
    for (int i = 0; i < 2; i++) {
        stages[i].sType = VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO;
        stages[i].pName = "main";
        stages[i].stage = i ? VK_SHADER_STAGE_FRAGMENT_BIT : VK_SHADER_STAGE_VERTEX_BIT;
        stages[i].module = i ? fs : vs;
    }
    VkVertexInputBindingDescription binding{0, 36, VK_VERTEX_INPUT_RATE_VERTEX};
    VkVertexInputAttributeDescription attributes[3]{};
    for (uint32_t i = 0; i < 3; i++)
        attributes[i] = {i, 0, VK_FORMAT_R32G32B32_SFLOAT, i * 12};
    VK_INFO(VkPipelineVertexInputStateCreateInfo, vi, PIPELINE_VERTEX_INPUT_STATE_CREATE_INFO);
    vi.vertexBindingDescriptionCount = 1;
    vi.pVertexBindingDescriptions = &binding;
    vi.vertexAttributeDescriptionCount = 3;
    vi.pVertexAttributeDescriptions = attributes;
    VK_INFO(VkPipelineInputAssemblyStateCreateInfo, ia, PIPELINE_INPUT_ASSEMBLY_STATE_CREATE_INFO);
    ia.topology = VK_PRIMITIVE_TOPOLOGY_TRIANGLE_LIST;
    VK_INFO(VkPipelineViewportStateCreateInfo, vp, PIPELINE_VIEWPORT_STATE_CREATE_INFO);
    vp.viewportCount = vp.scissorCount = 1;
    VK_INFO(VkPipelineRasterizationStateCreateInfo, rs, PIPELINE_RASTERIZATION_STATE_CREATE_INFO);
    rs.polygonMode = VK_POLYGON_MODE_FILL;
    rs.cullMode = VK_CULL_MODE_NONE;
    rs.frontFace = VK_FRONT_FACE_COUNTER_CLOCKWISE;
    rs.lineWidth = 1.f;
    VK_INFO(VkPipelineMultisampleStateCreateInfo, ms, PIPELINE_MULTISAMPLE_STATE_CREATE_INFO);
    ms.rasterizationSamples = AA;
    VK_INFO(VkPipelineDepthStencilStateCreateInfo, ds, PIPELINE_DEPTH_STENCIL_STATE_CREATE_INFO);
    ds.depthTestEnable = ds.depthWriteEnable = VK_TRUE;
    ds.depthCompareOp = VK_COMPARE_OP_LESS_OR_EQUAL;
    VkPipelineColorBlendAttachmentState blend{};
    blend.colorWriteMask = VK_COLOR_COMPONENT_R_BIT | VK_COLOR_COMPONENT_G_BIT |
        VK_COLOR_COMPONENT_B_BIT | VK_COLOR_COMPONENT_A_BIT;
    blend.srcColorBlendFactor = VK_BLEND_FACTOR_SRC_ALPHA;
    blend.srcAlphaBlendFactor = VK_BLEND_FACTOR_ONE;
    blend.dstAlphaBlendFactor = blend.dstColorBlendFactor = VK_BLEND_FACTOR_ONE_MINUS_SRC_ALPHA;
    blend.alphaBlendOp = blend.colorBlendOp = VK_BLEND_OP_ADD;
    VK_INFO(VkPipelineColorBlendStateCreateInfo, cb, PIPELINE_COLOR_BLEND_STATE_CREATE_INFO);
    cb.attachmentCount = 1;
    cb.pAttachments = &blend;
    VkDynamicState dyn[] = {VK_DYNAMIC_STATE_VIEWPORT, VK_DYNAMIC_STATE_SCISSOR};
    VK_INFO(VkPipelineDynamicStateCreateInfo, dynInfo, PIPELINE_DYNAMIC_STATE_CREATE_INFO);
    dynInfo.dynamicStateCount = 2;
    dynInfo.pDynamicStates = dyn;
    VK_INFO(VkGraphicsPipelineCreateInfo, info, GRAPHICS_PIPELINE_CREATE_INFO);
    info.stageCount = 2;
    info.pStages = stages;
    info.pVertexInputState = &vi;
    info.pInputAssemblyState = &ia;
    info.pViewportState = &vp;
    info.pRasterizationState = &rs;
    info.pMultisampleState = &ms;
    info.pDepthStencilState = &ds;
    info.pColorBlendState = &cb;
    info.pDynamicState = &dynInfo;
    info.layout = layout;
    info.renderPass = pass;
    CHECK_VK(vkCreateGraphicsPipelines(device, VK_NULL_HANDLE, 1, &info, nullptr, &opaque));
    ds.depthWriteEnable = VK_FALSE;
    blend.blendEnable = VK_TRUE;
    CHECK_VK(vkCreateGraphicsPipelines(device, VK_NULL_HANDLE, 1, &info, nullptr, &glass));
    return true;
}

bool Renderer::targets(uint32_t w, uint32_t h, bool direct) {
    if (color.w != w || color.h != h) releaseTargets();
    if (framebuffer && !direct) return true;
    constexpr auto temporary = VK_IMAGE_USAGE_TRANSIENT_ATTACHMENT_BIT;
    if (!image(color, w,h, 1, COLOR, VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT | temporary, AA) ||
        !image(depth, w,h, 1, zFormat, VK_IMAGE_USAGE_DEPTH_STENCIL_ATTACHMENT_BIT | temporary, AA)) return false;
    if (direct) return true;
    if (!image(resolved, w,h, 1, COLOR, VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT | VK_IMAGE_USAGE_TRANSFER_SRC_BIT,
               VK_SAMPLE_COUNT_1_BIT)) return false;
    VkImageView views[] = {color.view, depth.view, resolved.view};
    VK_INFO(VkFramebufferCreateInfo, fi, FRAMEBUFFER_CREATE_INFO);
    fi.renderPass = pass;
    fi.attachmentCount = 3;
    fi.pAttachments = views;
    fi.width = w;
    fi.height = h;
    fi.layers = 1;
    CHECK_VK(vkCreateFramebuffer(device, &fi, nullptr, &framebuffer));
    return true;
}

bool Renderer::texture(Image& dst, const uint8_t* src, uint32_t w, uint32_t h) {
    uint32_t levels = 1;
    if (!(w & (w-1)) && !(h & (h-1))) {
        for (auto dim = std::max(w,h); dim > 1; dim /= 2) ++levels;
    }
    const size_t bytes = w*h*4;
    if (!buffer(upload, bytes, VK_BUFFER_USAGE_TRANSFER_SRC_BIT) ||
        !image(dst, w,h, levels, COLOR, VK_IMAGE_USAGE_TRANSFER_SRC_BIT | VK_IMAGE_USAGE_TRANSFER_DST_BIT |
            VK_IMAGE_USAGE_SAMPLED_BIT, VK_SAMPLE_COUNT_1_BIT)) return false;
    std::memcpy(upload.cpu, src, bytes);
    if (!begin()) return false;
    VK_INFO(VkImageMemoryBarrier, b, IMAGE_MEMORY_BARRIER);
    b.image = dst.handle;
    b.srcQueueFamilyIndex = b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT,0,levels,0,1};
    b.oldLayout = VK_IMAGE_LAYOUT_UNDEFINED;
    b.newLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
    b.dstAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
    vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT,
        0, 0,nullptr, 0,nullptr, 1,&b);
    VkBufferImageCopy copy{};
    copy.imageSubresource = {VK_IMAGE_ASPECT_COLOR_BIT,0,0,1};
    copy.imageExtent = {w,h,1};
    vkCmdCopyBufferToImage(cmd, upload.handle, dst.handle, VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1,&copy);
    // Mips stay on the GPU. Each level becomes readable before its successor
    // consumes it. The final barrier covers all the levels, including level 0.
    for (uint32_t level = 0; level < levels; ++level) {
        b.subresourceRange.baseMipLevel = level;
        b.subresourceRange.levelCount = 1;
        b.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        b.newLayout = VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL;
        b.srcAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
        b.dstAccessMask = VK_ACCESS_TRANSFER_READ_BIT;
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT,
            0, 0,nullptr, 0,nullptr, 1,&b);
        if (level+1 == levels) break;
        VkImageBlit blit{};
        blit.srcSubresource = {VK_IMAGE_ASPECT_COLOR_BIT,level,0,1};
        blit.srcOffsets[1] = {int32_t(w),int32_t(h),1};
        w = std::max(1u, w/2);
        h = std::max(1u, h/2);
        blit.dstSubresource = {VK_IMAGE_ASPECT_COLOR_BIT,level+1,0,1};
        blit.dstOffsets[1] = {int32_t(w),int32_t(h),1};
        vkCmdBlitImage(cmd, dst.handle, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL,
            dst.handle, VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1, &blit, VK_FILTER_LINEAR);
    }
    b.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT,0,levels,0,1};
    b.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL;
    b.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
    b.srcAccessMask = VK_ACCESS_TRANSFER_READ_BIT | VK_ACCESS_TRANSFER_WRITE_BIT;
    b.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
    vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT,
        0, 0,nullptr, 0,nullptr, 1,&b);
    return submit();
}

bool Renderer::scene(const uint8_t* data, size_t bytes) {
#ifdef __ANDROID__
    if (!completeFrame()) return false;
#endif
    uint32_t header[14];
    if (!data || bytes < sizeof(header)) return false;
    std::memcpy(header, data, sizeof(header));
    const bool patches = header[0] != KEEP && (header[0] & PATCHES);
    if (patches) {
        header[0] &= ~PATCHES;
        if (!ready || !header[0] || header[0] % WALL_BYTES ||
            header[0] / WALL_BYTES > count[0] / 6) return false;
    }
    uint64_t expected = sizeof(header);
    for (unsigned i = 0; i < 2; i++) {
        const auto size = header[i];
        if (ready && size == KEEP) continue;
        if ((!size && !i) || size > MAX_VERTICES_BYTES || (size % TRIANGLE && !(i == 0 && patches))) return false;
        expected += size;
    }
    for (unsigned i = 0; i < 6; i++) {
        const auto w = header[2+i*2], h = header[3+i*2];
        if (ready && w == KEEP && h == KEEP) continue;
        if (w > MAX_TEXTURE || h > MAX_TEXTURE || (!w != !h)) return false;
        expected += w*h*4;
    }
    if (expected != bytes) return false;
    data += sizeof(header);
    if (patches) {
        // The entire packet must be valid before touching the resident mesh.
        // Each wall starts at a triangle boundary, with no overlapping edits.
        uint32_t end = 0;
        for (size_t pos = 0; pos < header[0]; pos += WALL_BYTES) {
            uint32_t offset;
            std::memcpy(&offset, data+pos, sizeof(offset));
            if (offset % 27 || offset < end || offset > count[0]*9 - 54) return false;
            end = offset+54;
        }
        auto* dst = static_cast<uint8_t*>(vertices[0].cpu);
        for (size_t pos = 0; pos < header[0]; pos += WALL_BYTES) {
            uint32_t offset;
            std::memcpy(&offset, data+pos, sizeof(offset));
            for (uint32_t j = 0; j < 6; j++) {
                const uint32_t vertex = offset / 9 + j;
                const auto* attributes = data + pos + 4 + j*24;
                std::memcpy(dst + vertex*36 + 12, attributes, 24);
                // Position never changes. Retain conservative bounds even
                // for a synthetic patch that activates leaf animation.
                float uv[3];
                std::memcpy(uv, attributes+12, sizeof(uv));
                if (uv[2] == 0.f && uv[0] < 0.f) {
                    auto& box = frustum.boxes[vertex / Frustum::stride];
                    box.wind = std::max(box.wind, -uv[0]);
                }
            }
        }
        data += header[0];
        header[0] = KEEP;
    }
    for (unsigned i = 0; i < 2; i++) {
        const auto size = header[i];
        if (size == KEEP) continue;
        if (size) {
            if (!buffer(vertices[i], size, VK_BUFFER_USAGE_VERTEX_BUFFER_BIT)) return false;
            std::memcpy(vertices[i].cpu, data, size);
        }
        count[i] = size / 36;
        if (i == 0 && (!frustum.rebuild(data, count[0]) ||
            !buffer(frustum.indices, count[0]*sizeof(uint32_t), VK_BUFFER_USAGE_INDEX_BUFFER_BIT))) return false;
        data += size;
    }
    VkDescriptorImageInfo images[6]{};
    VkDescriptorBufferInfo fixed{uniforms.handle, 0, sizeof(Uniforms)};
    VkWriteDescriptorSet writes[7]{};
    writes[0].sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET;
    writes[0].dstSet = set;
    writes[0].descriptorType = VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER;
    writes[0].descriptorCount = 1;
    writes[0].pBufferInfo = &fixed;
    for (unsigned i = 0; i < 6; i++) {
        const auto w = header[2+i*2], h = header[3+i*2];
        if (w != KEEP) {
            uint8_t black[4]{};
            if (!texture(maps[i], w ? data : black, w ? w : 1, h ? h : 1)) return false;
            data += w*h*4;
        }
        images[i] = {sampler, maps[i].view, VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL};
        auto& dst = writes[i+1];
        dst.sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET;
        dst.dstSet = set;
        dst.dstBinding = i+1;
        dst.descriptorType = VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER;
        dst.descriptorCount = 1;
        dst.pImageInfo = &images[i];
    }
    vkUpdateDescriptorSets(device, 7, writes, 0, nullptr);
    // Staging is only needed during texture updates. Don't retain a seventh
    // 2048² image on small devices while walking.
    upload.release(device);
    ready = true;
    return true;
}

bool Renderer::draw(const uint8_t* data, size_t bytes, void* rgba, size_t size, bool display) {
    float frame[46];
    if (!ready || !data || (!display && !rgba) || bytes < sizeof(frame)) return false;
    const auto motion = bytes - sizeof(frame);
    if (motion > MAX_DYNAMIC_BYTES || motion % TRIANGLE) return false;
    std::memcpy(frame, data, sizeof(frame));
    for (float v : frame) if (!std::isfinite(v)) return false;
    if (frame[0] < 1 || frame[1] < 1 || frame[0] > 8192 || frame[1] > 8192) return false;
    const auto w = uint32_t(frame[0]), h = uint32_t(frame[1]);
    const auto& limits = props.limits;
    if (frame[0] != float(w) || frame[1] != float(h) || w*h > MAX_FRAME_PIXELS || (!display && size < w*h*4) ||
        w > limits.maxFramebufferWidth || h > limits.maxFramebufferHeight ||
        w > limits.maxImageDimension2D || h > limits.maxImageDimension2D ||
        w > limits.maxViewportDimensions[0] || h > limits.maxViewportDimensions[1]) return false;
    bool direct = false;
#ifdef __ANDROID__
    if (!completeFrame()) return false;
    if (display && !acquireImage(w, h, direct)) return false;
#else
    if (display) return false;
#endif
    Uniforms values{};
    std::memcpy(values.fixed, frame+2, sizeof(values.fixed));
    for (uint32_t i = 0; i < 8; i++) std::memcpy(values.lights[i], frame+22+i*3, 3*sizeof(float));
    std::memcpy(uniforms.cpu, &values, sizeof(values));
    if (motion) {
        if (!buffer(dynamic, motion, VK_BUFFER_USAGE_VERTEX_BUFFER_BIT)) return false;
        std::memcpy(dynamic.cpu, data+sizeof(frame), motion);
    }
    if (!targets(w,h,direct)) return false;
    if (!display && !buffer(readback, w*h*4, VK_BUFFER_USAGE_TRANSFER_DST_BIT)) return false;
    if (!begin()) return false;
    VkClearValue clears[2]{};
    clears[1].depthStencil.depth = 1.f;
    VkRect2D rect{{0,0},{w,h}};
    const VkViewport vp{0,0,float(w),float(h),0,1};
    VK_INFO(VkRenderPassBeginInfo, rp, RENDER_PASS_BEGIN_INFO);
    rp.renderPass = pass;
    rp.framebuffer = framebuffer;
#ifdef __ANDROID__
    if (direct && !windowFramebuffer(rp.framebuffer)) return false;
#endif
    rp.renderArea = rect;
    rp.clearValueCount = 2;
    rp.pClearValues = clears;
    vkCmdBeginRenderPass(cmd, &rp, VK_SUBPASS_CONTENTS_INLINE);
    vkCmdSetViewport(cmd, 0, 1, &vp);
    vkCmdSetScissor(cmd, 0, 1, &rect);
    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, layout, 0, 1, &set, 0, nullptr);
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, opaque);
    auto triangles = [&](Buffer& b, uint32_t n) {
        VkDeviceSize offset = 0;
        vkCmdBindVertexBuffers(cmd, 0, 1, &b.handle, &offset);
        vkCmdDraw(cmd, n, 1, 0, 0);
    };
    const uint32_t visibleCount = frustum.filter(frame, count[0]);
    VkDeviceSize first = 0;
    vkCmdBindVertexBuffers(cmd, 0, 1, &vertices[0].handle, &first);
    vkCmdBindIndexBuffer(cmd, frustum.indices.handle, 0, VK_INDEX_TYPE_UINT32);
    vkCmdDrawIndexed(cmd, visibleCount, 1, 0, 0, 0);
    if (motion) triangles(dynamic, uint32_t(motion / 36));
    if (count[1]) {
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, glass);
        triangles(vertices[1], count[1]);
    }
    vkCmdEndRenderPass(cmd);
#ifdef __ANDROID__
    if (display) return publish(direct);
#endif

    VkBufferImageCopy copy{};
    copy.imageSubresource = {VK_IMAGE_ASPECT_COLOR_BIT,0,0,1};
    copy.imageExtent = {w,h,1};
    vkCmdCopyImageToBuffer(cmd, resolved.handle, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, readback.handle, 1, &copy);
    VK_INFO(VkMemoryBarrier, visible, MEMORY_BARRIER);
    visible.srcAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
    visible.dstAccessMask = VK_ACCESS_HOST_READ_BIT;
    vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_HOST_BIT,
        0, 1,&visible, 0,nullptr, 0,nullptr);
    if (!submit()) return false;
    std::memcpy(rgba, readback.cpu, w*h*4);
    return true;
}
} // namespace

extern "C" void* promenade_create() {
    auto* r = new (std::nothrow) Renderer{};
    if (r && r->initialize()) return r;
    delete r;
    return nullptr;
}

extern "C" void promenade_destroy(void* engine) {
    delete static_cast<Renderer*>(engine);
}

extern "C" bool promenade_scene(void* engine, const void* input, size_t bytes) {
    auto* r = static_cast<Renderer*>(engine);
    if (!r || !r->valid) return false;
    r->valid = r->scene(static_cast<const uint8_t*>(input), bytes);
    return r->valid;
}

extern "C" bool promenade_draw(void* engine, const void* input, size_t bytes, void* rgba, size_t size) {
    auto* r = static_cast<Renderer*>(engine);
    if (!r || !r->valid) return false;
    r->valid = r->draw(static_cast<const uint8_t*>(input), bytes, rgba, size);
    return r->valid;
}

extern "C" const char* promenade_device(void* engine) {
    return engine ? static_cast<Renderer*>(engine)->props.deviceName : "";
}

extern "C" int promenade_samples(void* engine) {
    return engine ? int(AA) : 0;
}

extern "C" bool promenade_surface(void* engine, void* window) {
    auto* r = static_cast<Renderer*>(engine);
    if (!r) return false;
#ifdef __ANDROID__
    return (!window || r->valid) && r->attach(static_cast<ANativeWindow*>(window));
#else
    return !window;
#endif
}

extern "C" bool promenade_present(void* engine, const void* input, size_t bytes) {
#ifdef __ANDROID__
    auto* r = static_cast<Renderer*>(engine);
    if (!r || !r->valid || !r->window) return false;
    const auto* data = static_cast<const uint8_t*>(input);
    if (r->draw(data, bytes, nullptr, 0, true)) return true;
    // The consumer may resize between acquire and present. Retry only this
    // transient failure, once, after retiring the old swapchain.
    if (r->outdated && r->draw(data, bytes, nullptr, 0, true)) return true;
    r->releaseWindow();
    r->valid = false;
#else
    (void)engine; (void)input; (void)bytes;
#endif
    return false;
}
