#include "survol.h"

#include <vulkan/vulkan.h>
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <new>

namespace {
constexpr size_t limit = 128u << 20;
struct Storage {
    VkBuffer buffer{};
    VkDeviceMemory allocation{};
    void* address{};
    VkDeviceSize capacity{};

    void release(VkDevice device) {
        if (address) vkUnmapMemory(device, allocation);
        if (buffer) vkDestroyBuffer(device, buffer, nullptr);
        if (allocation) vkFreeMemory(device, allocation, nullptr);
        *this = {};
    }

    bool ensure(VkDevice device, const VkPhysicalDeviceMemoryProperties& mem, size_t bytes) {
        if (bytes <= capacity) return true;
        release(device);
        VkBufferCreateInfo def{};
        def.sType = VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO;
        def.size = (bytes + 65535) & ~size_t(65535);
        def.usage = VK_BUFFER_USAGE_STORAGE_BUFFER_BIT;
        if (vkCreateBuffer(device, &def, nullptr, &buffer) != VK_SUCCESS) return false;
        VkMemoryRequirements req{};
        vkGetBufferMemoryRequirements(device, buffer, &req);
        VkMemoryAllocateInfo ai{};
        ai.sType = VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO;
        ai.allocationSize = req.size;
        // Espace hôte cohérent. Sur GPU intégré, priorité à une plage cacheable
        // pour éviter les lectures non groupées à travers le bus du GPU.
        constexpr VkMemoryPropertyFlags host = VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT |
                                                VK_MEMORY_PROPERTY_HOST_COHERENT_BIT;
        for (int pass = 0; pass < 2; ++pass) {
            for (uint32_t i = 0; i < mem.memoryTypeCount; ++i) {
                const auto f = mem.memoryTypes[i].propertyFlags;
                if (!(req.memoryTypeBits & (1u << i)) || (f & host) != host ||
                    bool(f & VK_MEMORY_PROPERTY_HOST_CACHED_BIT) != (pass == 0)) continue;
                ai.memoryTypeIndex = i;
                if (vkAllocateMemory(device, &ai, nullptr, &allocation) != VK_SUCCESS) continue;
                if (vkBindBufferMemory(device, buffer, allocation, 0) != VK_SUCCESS) return false;
                if (vkMapMemory(device, allocation, 0, VK_WHOLE_SIZE, 0, &address) != VK_SUCCESS) return false;
                capacity = def.size;
                return true;
            }
        }
        return false;
    }
};

struct Kernel {
    VkInstance instance{};
    VkPhysicalDeviceMemoryProperties memory{};
    VkDevice device{};
    VkQueue queue{};
    VkCommandPool pool{};
    VkCommandBuffer cmd{};
    VkDescriptorSetLayout layout{};
    VkDescriptorPool descriptors{};
    VkDescriptorSet set{};
    VkPipelineLayout pipeLayout{};
    VkPipeline pipeline{};
    VkFence fence{};
    Storage input, output;
    size_t last = 0;
    bool broken = false;

    bool start(const uint32_t* code, size_t length) {
        VkInstanceCreateInfo ci{};
        ci.sType = VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO;
        VkApplicationInfo app{};
        app.sType = VK_STRUCTURE_TYPE_APPLICATION_INFO;
        app.pApplicationName = "Angers Loire Carte";
        app.pEngineName = "ALC-survol";
        app.apiVersion = VK_API_VERSION_1_0;
        ci.pApplicationInfo = &app;
        if (vkCreateInstance(&ci, nullptr, &instance) != VK_SUCCESS) return false;
        uint32_t count = 0, family = 0;
        if (vkEnumeratePhysicalDevices(instance, &count, nullptr) < 0 || !count) return false;
        count = std::min(count,8u);
        VkPhysicalDevice gpu[8]{};
        if (vkEnumeratePhysicalDevices(instance, &count, gpu) < 0 || !count) return false;
        for (uint32_t i = 0; i < count && !device; ++i) {
            VkQueueFamilyProperties queues[32]{};
            uint32_t n = 0;
            vkGetPhysicalDeviceQueueFamilyProperties(gpu[i], &n, nullptr);
            n = std::min(n,32u);
            vkGetPhysicalDeviceQueueFamilyProperties(gpu[i], &n, queues);
            for (family = 0; family < n; ++family) {
                if (queues[family].queueFlags & VK_QUEUE_COMPUTE_BIT) break;
            }
            if (family == n) continue;
            const float priority = 1.f;
            VkDeviceQueueCreateInfo q{};
            q.sType = VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO;
            q.queueFamilyIndex = family;
            q.queueCount = 1;
            q.pQueuePriorities = &priority;
            VkDeviceCreateInfo di{};
            di.sType = VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO;
            di.queueCreateInfoCount = 1;
            di.pQueueCreateInfos = &q;
            if (vkCreateDevice(gpu[i], &di, nullptr, &device) != VK_SUCCESS) {
                device = VK_NULL_HANDLE;
                continue;
            }
            vkGetPhysicalDeviceMemoryProperties(gpu[i], &memory);
        }
        if (!device) return false;
        vkGetDeviceQueue(device, family, 0, &queue);
        VkCommandPoolCreateInfo pc{};
        pc.sType = VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO;
        pc.queueFamilyIndex = family;
        if (vkCreateCommandPool(device, &pc, nullptr, &pool) != VK_SUCCESS) return false;
        VkCommandBufferAllocateInfo ac{};
        ac.sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO;
        ac.commandPool = pool;
        ac.commandBufferCount = 1;
        if (vkAllocateCommandBuffers(device, &ac, &cmd) != VK_SUCCESS) return false;
        VkDescriptorSetLayoutBinding bindings[2]{};
        for (uint32_t i = 0; i < 2; ++i)
            bindings[i] = {i, VK_DESCRIPTOR_TYPE_STORAGE_BUFFER, 1, VK_SHADER_STAGE_COMPUTE_BIT, nullptr};
        VkDescriptorSetLayoutCreateInfo dl{};
        dl.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO;
        dl.bindingCount = 2;
        dl.pBindings = bindings;
        if (vkCreateDescriptorSetLayout(device, &dl, nullptr, &layout) != VK_SUCCESS) return false;
        VkDescriptorPoolSize slots{VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,2};
        VkDescriptorPoolCreateInfo dp{};
        dp.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO;
        dp.maxSets = dp.poolSizeCount = 1;
        dp.pPoolSizes = &slots;
        if (vkCreateDescriptorPool(device, &dp, nullptr, &descriptors) != VK_SUCCESS) return false;
        VkDescriptorSetAllocateInfo da{};
        da.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO;
        da.descriptorPool = descriptors;
        da.descriptorSetCount = 1;
        da.pSetLayouts = &layout;
        if (vkAllocateDescriptorSets(device, &da, &set) != VK_SUCCESS) return false;
        VkPushConstantRange range{VK_SHADER_STAGE_COMPUTE_BIT,0,64};
        VkPipelineLayoutCreateInfo pl{};
        pl.sType = VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO;
        pl.setLayoutCount = pl.pushConstantRangeCount = 1;
        pl.pSetLayouts = &layout;
        pl.pPushConstantRanges = &range;
        if (vkCreatePipelineLayout(device, &pl, nullptr, &pipeLayout) != VK_SUCCESS) return false;
        VkShaderModuleCreateInfo sm{};
        sm.sType = VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO;
        sm.pCode = code;
        sm.codeSize = length;
        VkShaderModule module{};
        if (vkCreateShaderModule(device, &sm, nullptr, &module) != VK_SUCCESS) return false;
        VkComputePipelineCreateInfo cp{};
        cp.sType = VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO;
        cp.stage.sType = VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO;
        cp.stage.stage = VK_SHADER_STAGE_COMPUTE_BIT;
        cp.stage.module = module;
        cp.stage.pName = "main";
        cp.layout = pipeLayout;
        auto r = vkCreateComputePipelines(device, VK_NULL_HANDLE, 1, &cp, nullptr, &pipeline);
        vkDestroyShaderModule(device, module, nullptr);
        if (r != VK_SUCCESS) return false;
        VkFenceCreateInfo fi{};
        fi.sType = VK_STRUCTURE_TYPE_FENCE_CREATE_INFO;
        return vkCreateFence(device, &fi, nullptr, &fence) == VK_SUCCESS;
    }
    ~Kernel() {
        if (device) {
            if (broken) vkDeviceWaitIdle(device);
            if (fence) vkDestroyFence(device, fence, nullptr);
            if (pool) vkDestroyCommandPool(device, pool, nullptr);
            if (pipeline) vkDestroyPipeline(device, pipeline, nullptr);
            if (pipeLayout) vkDestroyPipelineLayout(device, pipeLayout, nullptr);
            if (descriptors) vkDestroyDescriptorPool(device, descriptors, nullptr);
            if (layout) vkDestroyDescriptorSetLayout(device, layout, nullptr);
            output.release(device);
            input.release(device);
            vkDestroyDevice(device, nullptr);
        }
        if (instance) vkDestroyInstance(instance, nullptr);
    }

    bool run(size_t size, void* dest, size_t outBytes, uint32_t x, uint32_t y, const void* constants) {
        if (!output.ensure(device, memory, outBytes)) return false;
        if (vkResetCommandPool(device, pool, 0) != VK_SUCCESS) return false;
        VkDescriptorBufferInfo buffers[] = {{input.buffer,0,size},{output.buffer,0,outBytes}};
        VkWriteDescriptorSet writes[2]{};
        for (uint32_t i = 0; i < 2; ++i) {
            writes[i].sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET;
            writes[i].dstSet = set;
            writes[i].dstBinding = i;
            writes[i].descriptorCount = 1;
            writes[i].descriptorType = VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
            writes[i].pBufferInfo = &buffers[i];
        }
        vkUpdateDescriptorSets(device, 2, writes, 0, nullptr);
        VkCommandBufferBeginInfo begin{};
        begin.sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO;
        begin.flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT;
        if (vkBeginCommandBuffer(cmd, &begin) != VK_SUCCESS) return false;
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipeline);
        vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipeLayout, 0, 1, &set, 0, nullptr);
        if (constants) vkCmdPushConstants(cmd, pipeLayout, VK_SHADER_STAGE_COMPUTE_BIT, 0, 64, constants);
        vkCmdDispatch(cmd, x, y, 1);
        VkMemoryBarrier barrier{};
        barrier.sType = VK_STRUCTURE_TYPE_MEMORY_BARRIER;
        barrier.srcAccessMask = VK_ACCESS_SHADER_WRITE_BIT;
        barrier.dstAccessMask = VK_ACCESS_HOST_READ_BIT;
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, VK_PIPELINE_STAGE_HOST_BIT,
                             0, 1, &barrier, 0, nullptr, 0, nullptr);
        if (vkEndCommandBuffer(cmd) != VK_SUCCESS) return false;
        if (vkResetFences(device, 1, &fence) != VK_SUCCESS) return false;
        VkSubmitInfo submit{};
        submit.sType = VK_STRUCTURE_TYPE_SUBMIT_INFO;
        submit.commandBufferCount = 1;
        submit.pCommandBuffers = &cmd;
        if (vkQueueSubmit(queue, 1, &submit, fence) != VK_SUCCESS) return false;
        if (vkWaitForFences(device, 1, &fence, VK_TRUE, 5000000000ull) != VK_SUCCESS) {
            broken = true;
            return false;
        }
        std::memcpy(dest, output.address, outBytes);
        last = size;
        return true;
    }
};
}

void* survol_kernel(const uint32_t* spirv, size_t bytes) {
    if (!spirv || bytes < 20 || bytes % 4) return nullptr;
    auto* k = new(std::nothrow) Kernel;
    if (k && k->start(spirv, bytes)) return k;
    delete k;
    return nullptr;
}
void survol_destroy(void* kernel) {
    delete static_cast<Kernel*>(kernel);
}
bool survol_dispatch(void* kernel, const void* source, size_t size, void* out, size_t outBytes,
                     uint32_t groupsX, uint32_t groupsY, const void* constants) {
    auto* k = static_cast<Kernel*>(kernel);
    if (!k || k->broken) return false;
    const auto previous = k->last;
    k->last = 0;
    if (!out || !outBytes || outBytes > limit || size > limit ||
        !groupsX || !groupsY || groupsX > 65535 || groupsY > 65535) return false;
    if (source) {
        if (!size || !k->input.ensure(k->device, k->memory, size)) return false;
        std::memcpy(k->input.address, source, size);
    } else {
        if (size || !previous) return false;
        size = previous;
    }
    return k->run(size, out, outBytes, groupsX, groupsY, constants);
}

#include "survol_spv.h"
#include <memory>

namespace {
constexpr uint32_t header = 8, stride = 18, tile = 8, tileY = 4;
struct Scene {
    uint32_t w, h, count, mask, words, texture;
    uint32_t first() const { return header + words; }
    uint32_t columns() const { return (w + tile - 1) / tile; }
    uint32_t rows() const { return (h + tileY - 1) / tileY; }
};
bool parse(const void* packet, size_t bytes, Scene& s) {
    if (!packet || bytes < header * 4 || bytes > (64u<<20) || bytes % 4) return false;
    uint32_t a[header];
    std::memcpy(a, packet, sizeof(a));
    if (a[0]!=0x31564c41 || !a[1] || !a[2] || a[1]>8192 || a[2]>8192 ||
        a[3] > bytes/(stride*4) || a[4]>65535 || a[5]>1 || a[7]!=bytes/4) return false;
    float night;
    std::memcpy(&night,a+6,4);
    if (!(night>=0.f && night<=1.f)) return false;
    uint32_t n = a[1]*a[2];
    s = {a[1],a[2],a[3],a[5],3*n+a[5]*((n+31)/32),a[4]};
    return s.words <= (8u<<20) && s.first()+stride*s.count+3*s.texture <= a[7];
}
struct Extent {
    uint16_t l,r,t,b;
    uint8_t minx,miny,maxx,maxy;
};
template<class T>
using Array = std::unique_ptr<T[], decltype(&std::free)>;

bool textures(const Scene& scene, const uint8_t* raw, size_t size) {
    const uint32_t table = scene.first()+stride*scene.count;
    uint32_t data = table+3*scene.texture;
    for (uint32_t t=table; t<table+3*scene.texture; t+=3) {
        uint32_t tex[3];
        std::memcpy(tex,raw+t*4,12);
        if (!tex[0] || tex[0]>8192 || !tex[1] || tex[1]>8192 || tex[2]!=data) return false;
        data+=tex[0]*tex[1];
        if (data > size/4) return false;
    }
    return data==size/4;
}

// Limites communes au shader et au moteur CPU. Les conversions d'indices et
// les produits de dimensions sont bornés avant toute lecture de texture.
inline bool attributes(const float (&a)[stride], const Scene& scene) {
    for (auto v:a) if (!(std::abs(v)<=16777216.)) return false;
    if (a[9]<0 || a[11]<-1 || a[11]>scene.texture || (a[11]>0 && a[11]!=std::floor(a[11]))) return false;
    for (uint32_t j=12;j<18;++j) if (std::abs(a[j])>65536) return false;
    return true;
}

bool bins(Kernel* k, const Scene& scene, const void* src, size_t size, void* dest, size_t outBytes) {
    const auto* raw = static_cast<const uint8_t*>(src);
    if (!textures(scene,raw,size)) return false;
    const auto data=uint32_t((size-outBytes)/4);
    const auto cols = scene.columns(), rows = scene.rows(), count = cols*rows;
    Array<uint32_t> offsets(static_cast<uint32_t*>(std::calloc(count+1,4)),std::free);
    Array<Extent> extents(static_cast<Extent*>(std::calloc(scene.count+1,sizeof(Extent))),std::free);
    if (!offsets || !extents) return false;
    uint32_t refs = 0;
    for (uint32_t i = 0; i < scene.count; ++i) {
        float a[stride];
        std::memcpy(a,raw+4*(scene.first()+stride*i),sizeof(a));
        if (!attributes(a,scene)) return false;
        const double x=a[0], y=a[1];
        const double det=(a[3]-x)*(a[7]-y)-(a[4]-y)*(a[6]-x);
        if (std::abs(det)<.001) continue;
        int left=std::max(0,int(std::ceil(std::min({a[0],a[3],a[6]}))));
        int right=std::min(int(scene.w)-1,int(std::floor(std::max({a[0],a[3],a[6]}))));
        int top=std::max(0,int(std::ceil(std::min({a[1],a[4],a[7]})-.92)));
        int bottom=std::min(int(scene.h)-1,int(std::floor(std::max({a[1],a[4],a[7]})-.92)));
        if (left>right || top>bottom) continue;
        auto& e=extents[i];
        e.l=left/tile; e.r=right/tile+1; e.t=top/tileY; e.b=bottom/tileY+1;
        e.minx=left%tile; e.maxx=right%tile; e.miny=top%tileY; e.maxy=bottom%tileY;
        refs+=(e.r-e.l)*(e.b-e.t);
        // Une scène pathologique doit revenir au worker, sans soumettre au
        // pilote une boucle non bornée ou une quantité démesurée de travail.
        if (refs>4u*1024*1024) return false;
        for (uint32_t y=e.t; y<e.b; ++y)
            for (uint32_t j=e.l+cols*y;j<e.r+cols*y;++j)
                if (++offsets[j]>16384) return false;
    }
    if (!refs) {
        std::memcpy(dest,raw+header*4,outBytes);
        return true;
    }
    const size_t total=size-outBytes+4*(3*count+refs);
    if (total>limit || !k->input.ensure(k->device,k->memory,total) ||
        !k->output.ensure(k->device,k->memory,outBytes)) return false;
    auto* a=static_cast<uint32_t*>(k->input.address);
    // La sortie reçoit le fond directement. Les tuiles non couvertes ne
    // consomment ni groupe de travail ni bande passante du shader.
    const size_t payload=header*4+outBytes;
    std::memcpy(a,src,header*4);
    // Supprimer le trou laissé par le fond dans le tampon de lecture.
    // Les textures gardent des indices absolus, décalés une fois côté hôte.
    a[7]=data;
    std::memcpy(a+header,raw+payload,size-payload);
    for (uint32_t i=header+stride*scene.count+2;i<header+stride*scene.count+3*scene.texture;i+=3)
        a[i]-=scene.words;
    std::memcpy(k->output.address,raw+header*4,outBytes);
    uint32_t cursor=data+3*count;
    for (uint32_t t=0;t<count;++t) {
        a[data+2*t]=cursor;
        cursor+=offsets[t];
        offsets[t]=a[data+2*t];
    }
    for (uint32_t i=0;i<scene.count;++i) {
        const auto e=extents[i];
        if (e.l==e.r) continue;
        // Test conservateur par demi-plans pour les longues faces étroites.
        // La boîte de la tuile est élargie pour la tolérance barycentrique.
        const bool prune=(e.r-e.l)*(e.b-e.t)>4;
        double nx[3]{}, ny[3]{}, lim[3]{};
        if (prune) {
            float pts[9];
            std::memcpy(pts,raw+4*(scene.first()+stride*i),sizeof(pts));
            double x=pts[0], y=pts[1];
            double d=(pts[3]-x)*(pts[7]-y)-(pts[4]-y)*(pts[6]-x);
            double dir=d>0.?1.:-1.;
            for (int j=0;j<3;j++) {
                int q=j*3,r=(q+3)%9;
                nx[j]=dir*(double(pts[q+1])-pts[r+1]);
                ny[j]=dir*(double(pts[r])-pts[q]);
                double pad=0.02+0.000002*(std::abs(pts[q])+std::abs(pts[q+1]));
                lim[j]=nx[j]*pts[q]+ny[j]*(pts[q+1]-.92)
                      -std::abs(nx[j])*(3.5+pad)-std::abs(ny[j])*((tileY-1)*.5+pad)-std::abs(d)*.00002;
            }
        }
        // Les 64 Mio du paquet limitent l'indice à 20 bits. Les douze
        // autres codent la boîte exacte (4 × 3 bits) dans la tuile 8 × 4.
        for (uint32_t y=e.t; y<e.b; ++y) {
            uint32_t loY = y==e.t ? e.miny:0, hiY = y+1==e.b ? e.maxy:tileY-1;
            for (uint32_t x=e.l; x<e.r; ++x) {
                if (prune) {
                    const double px=x*tile+3.5, py=y*tileY+(tileY-1)*.5;
                    if (nx[0]*px+ny[0]*py<lim[0] || nx[1]*px+ny[1]*py<lim[1] ||
                        nx[2]*px+ny[2]*py<lim[2]) continue;
                }
                uint32_t loX = x==e.l ? e.minx:0, hiX = x+1==e.r ? e.maxx:7;
                a[offsets[cols*y+x]++]=i|(loX<<20)|(loY<<23)|(hiX<<26)|(hiY<<29);
            }
        }
    }
    uint32_t active=0;
    for (uint32_t t=0;t<count;++t) {
        a[data+2*t+1]=offsets[t];
        if (offsets[t]!=a[data+2*t]) a[data+2*count+active++]=t;
    }
    if (!active) {
        std::memcpy(dest,raw+header*4,outBytes);
        return true;
    }
    // Au-delà de 65 535 tuiles occupées, distribuer les groupes sur deux
    // axes, y compris sur les appareils limités au minimum de Vulkan 1.0.
    const uint32_t bands=(active+65534)/65535;
    a[0]=active;
    return k->run(total,dest,outBytes,(active+bands-1)/bands,bands,nullptr);
}
}

void* survol_create() { return survol_kernel(survolShader,sizeof(survolShader)); }
size_t survol_bytes(const void* packet, size_t n) {
    Scene scene{};
    return parse(packet,n,scene) ? scene.words*4 : 0;
}
bool survol_draw(void* kernel, const void* packet, size_t n, void* out, size_t outBytes) {
    auto* k=static_cast<Kernel*>(kernel);
    Scene scene{};
    if (!k || k->broken || !out || !parse(packet,n,scene) || outBytes!=scene.words*4) return false;
    k->last=0;
    return bins(k,scene,packet,n,out,outBytes);
}

namespace {
// Les buffers de la passerelle ne sont pas nécessairement alignés. memcpy
// à taille constante donne au compilateur un accès sans hypothèse d'alignement.
template<class T> inline T getWord(const uint8_t* src, uint32_t index) {
    static_assert(sizeof(T)==4);
    T v;
    std::memcpy(&v, src+4*index, 4);
    return v;
}
template<class T> inline void setWord(uint8_t* dst, uint32_t index, T v) {
    static_assert(sizeof(T)==4);
    std::memcpy(dst+4*index, &v, 4);
}
struct Plans {
    uint8_t *pix, *ids, *front, *mask;
    const uint8_t *raw, *table;
    uint32_t width;
    double night;
};
struct Triangle {
    int l,r,t,b;
    double x,y,ux,uy,vx,vy,det;
};
enum class Material { Solid, Glass, Texture };

// Même précision intermédiaire et même ordre des mises à jour que
// survol-raster.js. La profondeur est arrondie en float32 à chaque écriture.
// Les trois spécialisations sortent les tests de matériau de la boucle.
template<Material mode>
void paint(const Plans& p, const Triangle& q, const float* a) {
#ifdef __clang__
#pragma clang fp contract(off)
#endif
    const double du=q.vy/q.det, dv=-q.uy/q.det;
    const double z=a[2], hu=a[5]-z, hv=a[8]-z;
    const auto col=uint32_t(a[9]);
    const int red=col>>16, green=(col>>8)&255, blue=col&255;
    const uint32_t solid=0xff000000u|(blue<<16)|(green<<8)|red;
    const uint32_t id=uint32_t(std::max(0.f,a[10]));
    auto* mask=a[10]<0 ? p.mask : nullptr;
    const double alpha=-a[11], remain=1.-alpha;
    const double s0=a[12], t0=a[13], su=a[14]-s0, tu=a[15]-t0;
    const double sv=a[16]-s0, tv=a[17]-t0;
    const uint8_t* tex=nullptr;
    int w=0,h=0;
    if constexpr (mode==Material::Texture) {
        const auto i=(uint32_t(a[11])-1)*3;
        w=int(getWord<uint32_t>(p.table,i));
        h=int(getWord<uint32_t>(p.table,i+1));
        tex=p.raw+4*getWord<uint32_t>(p.table,i+2);
    }
    const double dx=q.l-q.x;
    for (int y=q.t; y<=q.b; ++y) {
        const double dy=y-q.y;
        double u=(dx*q.vy-dy*q.vx)/q.det, v=(q.ux*dy-q.uy*dx)/q.det;
        uint32_t i=y*p.width+q.l;
        for (int x=q.l; x<=q.r; ++x,++i,u+=du,v+=dv) {
            // Si le pas s'éloigne du bord, aucun autre pixel de cette
            // ligne ne pourra franchir ce demi-plan.
            if (u<-.00001) { if (du<=0.) break; continue; }
            if (v<-.00001) { if (dv<=0.) break; continue; }
            if (u+v>1.00001) continue;
            const double d=z+hu*u+hv*v;
            if (d+.012<getWord<float>(p.front,i)) continue;
            uint32_t rgba=solid;
            if constexpr (mode==Material::Glass) {
                const auto old=getWord<uint32_t>(p.pix,i);
                const auto r=uint32_t(red*alpha+(old&255)*remain);
                const auto g=uint32_t(green*alpha+((old>>8)&255)*remain);
                const auto b=uint32_t(blue*alpha+((old>>16)&255)*remain);
                rgba=0xff000000u|(b<<16)|(g<<8)|r;
            }
            if constexpr (mode==Material::Texture) {
                const double s=(s0+u*su+v*sv)*w, t=(t0+u*tu+v*tv)*h;
                const int ix=std::clamp(int(s),0,w-1), iy=std::clamp(int(t),0,h-1);
                const auto* c=tex+4*(ix+w*iy);
                if (c[3]<120) continue;
                const int r=c[0]*red/255, g=c[1]*green/255, b=c[2]*blue/255;
                rgba=0xff000000u|(b<<16)|(g<<8)|r;
                if (p.night && id && b-r>22 && g-r>10 && r<125 && b>68 && b<182 &&
                    (int(s*4/w)+5*int(t*4/h)+int(a[11])*3)%7<4) {
                    rgba=0xfe000000u|uint32_t(r+(253-r)*p.night)|
                         (uint32_t(g+(209-g)*p.night)<<8)|(uint32_t(b+(117-b)*p.night)<<16);
                }
            }
            setWord(p.pix,i,rgba);
            if (mask) mask[i>>3] |= uint8_t(1u<<(i&7));
            if constexpr (mode!=Material::Glass) {
                setWord(p.front,i,float(d));
                if (id) setWord(p.ids,i,id);
            }
        }
    }
}
}

bool survol_cpu(const void* packet, size_t n, void* out, size_t outBytes) {
#ifdef __clang__
#pragma clang fp contract(off)
#endif
    Scene scene{};
    const auto* raw=static_cast<const uint8_t*>(packet);
    if (!out || !parse(packet,n,scene) || outBytes!=scene.words*4 || !textures(scene,raw,n)) return false;
    auto* pix=static_cast<uint8_t*>(out);
    if (pix!=raw+4*header) {
        const auto srcAddr=reinterpret_cast<uintptr_t>(packet), dstAddr=reinterpret_cast<uintptr_t>(out);
        if (dstAddr>=srcAddr ? dstAddr-srcAddr<n : srcAddr-dstAddr<outBytes) return false;
        std::memcpy(pix,raw+4*header,outBytes);
    }
    const auto bytes=4*scene.w*scene.h;
    const Plans planes{pix,pix+bytes,pix+2*bytes,scene.mask?pix+3*bytes:nullptr,raw,
                       raw+4*(scene.first()+stride*scene.count),scene.w,getWord<float>(raw,6)};
    uint32_t budget=128u<<20;
    for (uint32_t i=0;i<scene.count;++i) {
        float a[stride];
        std::memcpy(a,raw+4*(scene.first()+stride*i),sizeof(a));
        if (!attributes(a,scene)) return false;
        const double x=a[0], y=a[1]-.92, x1=a[3], y1=a[4]-.92, x2=a[6], y2=a[7]-.92;
        const double ux=x1-x, uy=y1-y, vx=x2-x, vy=y2-y, det=ux*vy-uy*vx;
        if (std::abs(det)<.001) continue;
        const int l=std::max(0,int(std::ceil(std::min({x,x1,x2}))));
        const int r=std::min(int(scene.w)-1,int(std::floor(std::max({x,x1,x2}))));
        const int t=std::max(0,int(std::ceil(std::min({y,y1,y2}))));
        const int b=std::min(int(scene.h)-1,int(std::floor(std::max({y,y1,y2}))));
        if (l>r || t>b) continue;
        const uint32_t area=uint32_t(r-l+1)*(b-t+1);
        if (area>budget) return false;
        budget-=area;
        const Triangle q{l,r,t,b,x,y,ux,uy,vx,vy,det};
        if (a[11]<0.) paint<Material::Glass>(planes,q,a);
        else if (a[11]>0.) paint<Material::Texture>(planes,q,a);
        else paint<Material::Solid>(planes,q,a);
    }
    return true;
}
