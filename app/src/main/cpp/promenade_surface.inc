// Android members of Renderer. One command buffer and uniform block are
// shared with the offscreen path. The current frame can run while the caller
// constructs the next one. Only the next mutation waits on its GPU fence.
// Presentation may retain its semaphore longer, so each swapchain image
// owns one. Reacquiring that image permits reuse of its semaphore.
struct WindowImage {
    VkImage image{};
    VkImageView view{};
    VkFramebuffer framebuffer{};
    VkSemaphore done{};
};
static constexpr uint32_t maxImages = 16;
ANativeWindow* window{};
VkSurfaceKHR surface{};
VkSwapchainKHR chain{};
VkExtent2D extent{};
VkImageUsageFlags usage{};
VkFormat format{};
VkSemaphore acquired{};
WindowImage images[maxImages]{};
uint32_t queueFamily{}, index{};
int32_t width{}, height{};
bool pending{}, outdated{};

bool completeFrame() {
    if (pending) {
        CHECK_VK(vkWaitForFences(device, 1, &fence, VK_TRUE, UINT64_MAX));
        pending = false;
    }
    return true;
}

void releaseFrames() {
    for (auto& i : images) {
        if (i.framebuffer) vkDestroyFramebuffer(device, i.framebuffer, nullptr);
        i.framebuffer = {};
    }
}

void retireChain() {
    if (chain || acquired) {
        vkDeviceWaitIdle(device);
        pending = false;
        releaseFrames();
        for (auto& i : images) {
            if (i.view) vkDestroyImageView(device, i.view, nullptr);
            if (i.done) vkDestroySemaphore(device, i.done, nullptr);
            i = {};
        }
        if (acquired) vkDestroySemaphore(device, acquired, nullptr);
        if (chain) vkDestroySwapchainKHR(device, chain, nullptr);
        acquired = {};
        chain = {};
    }
    outdated = false;
}

void releaseWindow() {
    retireChain();
    if (surface) vkDestroySurfaceKHR(instance, surface, nullptr);
    if (window) ANativeWindow_release(window);
    surface = {};
    window = {};
}

bool attach(ANativeWindow* target) {
    if (target == window) return true;
    releaseWindow();
    if (!target) return true;
    VK_INFO(VkAndroidSurfaceCreateInfoKHR, ci, ANDROID_SURFACE_CREATE_INFO_KHR);
    ci.window = target;
    VkSurfaceKHR created{};
    CHECK_VK(vkCreateAndroidSurfaceKHR(instance, &ci, nullptr, &created));
    VkBool32 supported = VK_FALSE;
    if (vkGetPhysicalDeviceSurfaceSupportKHR(gpu, queueFamily, created, &supported) != VK_SUCCESS || !supported) {
        vkDestroySurfaceKHR(instance, created, nullptr);
        return false;
    }
    ANativeWindow_acquire(target);
    window = target;
    surface = created;
    return true;
}

bool createChain(int32_t newWidth, int32_t newHeight) {
    retireChain();
    VkSurfaceCapabilitiesKHR caps{};
    CHECK_VK(vkGetPhysicalDeviceSurfaceCapabilitiesKHR(gpu, surface, &caps));
    extent = caps.currentExtent;
    if (extent.width == UINT32_MAX) {
        extent.width = std::clamp(uint32_t(newWidth), caps.minImageExtent.width, caps.maxImageExtent.width);
        extent.height = std::clamp(uint32_t(newHeight), caps.minImageExtent.height, caps.maxImageExtent.height);
    }
    if (!extent.width || !extent.height || extent.width > INT32_MAX || extent.height > INT32_MAX) return false;

    // Both scene and alpha are already display-encoded RGBA. Avoid an
    // extra sRGB conversion, and never present an opaque black sky.
    VkSurfaceFormatKHR formats[64]{};
    uint32_t n = 64;
    VkResult result = vkGetPhysicalDeviceSurfaceFormatsKHR(gpu, surface, &n, formats);
    if (result != VK_SUCCESS && result != VK_INCOMPLETE) return false;
    format = VK_FORMAT_UNDEFINED;
    for (uint32_t i = 0; i < n; ++i) {
        if (formats[i].colorSpace != VK_COLOR_SPACE_SRGB_NONLINEAR_KHR) continue;
        if (formats[i].format == COLOR || formats[i].format == VK_FORMAT_UNDEFINED) {
            format = COLOR;
            break;
        }
        if (formats[i].format == VK_FORMAT_B8G8R8A8_UNORM) format = formats[i].format;
    }
    if (format == VK_FORMAT_UNDEFINED) return false;
    VkCompositeAlphaFlagBitsKHR alpha = VK_COMPOSITE_ALPHA_PRE_MULTIPLIED_BIT_KHR;
    if (!(caps.supportedCompositeAlpha & alpha)) {
        // TextureView.isOpaque=false establishes premultiplied composition
        // on Android implementations which delegate alpha to the consumer.
        alpha = VK_COMPOSITE_ALPHA_INHERIT_BIT_KHR;
        if (!(caps.supportedCompositeAlpha & alpha)) return false;
    }
    const auto direct = VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT | VK_IMAGE_USAGE_TRANSFER_SRC_BIT;
    usage = (format == COLOR && (caps.supportedUsageFlags & direct) == direct) ? direct : 0;
    VkFormatProperties features{};
    vkGetPhysicalDeviceFormatProperties(gpu, format, &features);
    if ((caps.supportedUsageFlags & VK_IMAGE_USAGE_TRANSFER_DST_BIT) &&
        (features.optimalTilingFeatures & VK_FORMAT_FEATURE_BLIT_DST_BIT)) usage |= VK_IMAGE_USAGE_TRANSFER_DST_BIT;
    if (!usage) return false;
    VK_INFO(VkSwapchainCreateInfoKHR, ci, SWAPCHAIN_CREATE_INFO_KHR);
    ci.surface = surface;
    ci.minImageCount = caps.minImageCount + 1;
    if (caps.maxImageCount && ci.minImageCount > caps.maxImageCount) ci.minImageCount = caps.maxImageCount;
    ci.imageFormat = format;
    ci.imageColorSpace = VK_COLOR_SPACE_SRGB_NONLINEAR_KHR;
    ci.imageExtent = extent;
    ci.imageArrayLayers = 1;
    ci.imageUsage = usage;
    ci.imageSharingMode = VK_SHARING_MODE_EXCLUSIVE;
    // The WebView camera already uses the orientation of the Android view.
    ci.preTransform = (caps.supportedTransforms & VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR) ?
        VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR : caps.currentTransform;
    ci.compositeAlpha = alpha;
    ci.presentMode = VK_PRESENT_MODE_FIFO_KHR;
    ci.clipped = VK_TRUE;
    CHECK_VK(vkCreateSwapchainKHR(device, &ci, nullptr, &chain));
    VkImage handles[maxImages]{};
    n = maxImages;
    CHECK_VK(vkGetSwapchainImagesKHR(device, chain, &n, handles));
    VK_INFO(VkSemaphoreCreateInfo, si, SEMAPHORE_CREATE_INFO);
    CHECK_VK(vkCreateSemaphore(device, &si, nullptr, &acquired));
    for (uint32_t i = 0; i < n; ++i) {
        images[i].image = handles[i];
        CHECK_VK(vkCreateSemaphore(device, &si, nullptr, &images[i].done));
    }
    width = newWidth;
    height = newHeight;
    return n > 0;
}

bool acquireImage(uint32_t w, uint32_t h, bool& direct) {
    const auto actualWidth = ANativeWindow_getWidth(window);
    const auto actualHeight = ANativeWindow_getHeight(window);
    if (actualWidth <= 0 || actualHeight <= 0) return false;
    if (!chain || outdated || width != actualWidth || height != actualHeight) {
        if (!createChain(actualWidth, actualHeight)) return false;
    }
    direct = (usage & VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT) && extent.width == w && extent.height == h;
    if (!direct && !(usage & VK_IMAGE_USAGE_TRANSFER_DST_BIT)) return false;
    // Avoid an indefinite acquire when the TextureView consumer stops.
    const auto result = vkAcquireNextImageKHR(device, chain, 1000000000ULL, acquired, VK_NULL_HANDLE, &index);
    outdated = result == VK_ERROR_OUT_OF_DATE_KHR;
    return result == VK_SUCCESS || result == VK_SUBOPTIMAL_KHR;
}

// At matching resolution resolve MSAA straight to the acquired image. This
// path neither allocates an intermediate resolved image nor records a blit.
bool windowFramebuffer(VkFramebuffer& target) {
    auto& i = images[index];
    if (!i.view) {
        VK_INFO(VkImageViewCreateInfo, vi, IMAGE_VIEW_CREATE_INFO);
        vi.image = i.image;
        vi.format = format;
        vi.viewType = VK_IMAGE_VIEW_TYPE_2D;
        vi.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT,0,1,0,1};
        CHECK_VK(vkCreateImageView(device, &vi, nullptr, &i.view));
    }
    if (!i.framebuffer) {
        VkImageView views[] = {color.view, depth.view, i.view};
        VK_INFO(VkFramebufferCreateInfo, fi, FRAMEBUFFER_CREATE_INFO);
        fi.renderPass = pass;
        fi.attachmentCount = 3;
        fi.pAttachments = views;
        fi.width = extent.width;
        fi.height = extent.height;
        fi.layers = 1;
        CHECK_VK(vkCreateFramebuffer(device, &fi, nullptr, &i.framebuffer));
    }
    target = i.framebuffer;
    return true;
}

bool publish(bool direct) {
    auto& i = images[index];
    VK_INFO(VkImageMemoryBarrier, b, IMAGE_MEMORY_BARRIER);
    b.image = i.image;
    b.srcQueueFamilyIndex = b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT,0,1,0,1};
    VkPipelineStageFlags stage = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    b.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL; // final layout of the shared render pass
    b.srcAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    if (!direct) {
        // Different surface resolution or BGRA. Do scaling and channel
        // conversion on GPU; no host buffer and no JNI pixel payload.
        stage = VK_PIPELINE_STAGE_TRANSFER_BIT;
        b.oldLayout = VK_IMAGE_LAYOUT_UNDEFINED;
        b.newLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        b.srcAccessMask = 0;
        b.dstAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
        vkCmdPipelineBarrier(cmd, stage, stage, 0, 0,nullptr, 0,nullptr, 1,&b);
        VkImageBlit blit{};
        blit.srcSubresource = blit.dstSubresource = {VK_IMAGE_ASPECT_COLOR_BIT,0,0,1};
        blit.srcOffsets[1] = {int32_t(resolved.w),int32_t(resolved.h),1};
        blit.dstOffsets[1] = {int32_t(extent.width),int32_t(extent.height),1};
        vkCmdBlitImage(cmd, resolved.handle, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, i.image,
            VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1,&blit, VK_FILTER_LINEAR);
        b.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        b.srcAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
    }
    b.newLayout = VK_IMAGE_LAYOUT_PRESENT_SRC_KHR;
    b.dstAccessMask = 0;
    vkCmdPipelineBarrier(cmd, stage | VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT,
                         0, 0,nullptr, 0,nullptr, 1,&b);
    CHECK_VK(vkEndCommandBuffer(cmd));
    VK_INFO(VkSubmitInfo, si, SUBMIT_INFO);
    si.waitSemaphoreCount = si.signalSemaphoreCount = si.commandBufferCount = 1;
    si.pWaitSemaphores = &acquired;
    // The automatic layout transition at render-pass start can precede
    // color output. The acquired image must be available before that
    // transition. For a blit, only the transfer stage needs to wait.
    const VkPipelineStageFlags wait = direct ? VkPipelineStageFlags(VK_PIPELINE_STAGE_ALL_COMMANDS_BIT) : stage;
    si.pWaitDstStageMask = &wait;
    si.pCommandBuffers = &cmd;
    si.pSignalSemaphores = &i.done;
    CHECK_VK(vkResetFences(device, 1, &fence));
    CHECK_VK(vkQueueSubmit(queue, 1, &si, fence));
    pending = true;
    VK_INFO(VkPresentInfoKHR, pi, PRESENT_INFO_KHR);
    pi.waitSemaphoreCount = pi.swapchainCount = 1;
    pi.pWaitSemaphores = &i.done;
    pi.pSwapchains = &chain;
    pi.pImageIndices = &index;
    auto result = vkQueuePresentKHR(queue, &pi);
    outdated = result == VK_ERROR_OUT_OF_DATE_KHR;
    return result == VK_SUCCESS || result == VK_SUBOPTIMAL_KHR;
}
