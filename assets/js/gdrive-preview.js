/**
 * Google Drive Preview Manager
 *
 * Features:
 * - Click-to-load iframe.
 * - Remove iframe when closed.
 * - Maximum one managed active iframe.
 * - Google Drive Resource Key support.
 * - Dynamic content and TablePress compatibility.
 * - No external JavaScript dependencies.
 */

(() => {
    "use strict";

    const INSTANCE_KEY = "__wordpressGDrivePreviewManager";

    // Prevent duplicate initialization.
    if (window[INSTANCE_KEY]) {
        return;
    }

    window[INSTANCE_KEY] = true;

    const SELECTOR = "details.gdrive-preview";
    const CONTAINER_SELECTOR = ".gdrive-frame-container";
    const FILE_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

    let activePreview = null;
    let reconciliationScheduled = false;

    /**
     * Build a validated Google Drive preview URL.
     */
    function buildPreviewUrl(preview) {
        const fileId = (
            preview.dataset.fileId || ""
        ).trim();

        const resourceKey = (
            preview.dataset.resourceKey || ""
        ).trim();

        if (!FILE_ID_PATTERN.test(fileId)) {
            return null;
        }

        const url = new URL(
            `https://drive.google.com/file/d/${fileId}/preview`
        );

        if (resourceKey) {
            url.searchParams.set("resourcekey", resourceKey);
        }

        return url.toString();
    }

    /**
     * Check whether the preview is visible.
     */
    function isVisible(preview) {
        if (!preview.isConnected) {
            return false;
        }

        if (preview.getClientRects().length === 0) {
            return false;
        }

        const style = window.getComputedStyle(preview);

        return (
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            style.visibility !== "collapse"
        );
    }

    /**
     * Remove all content from the iframe container.
     */
    function removeFrame(preview) {
        const container = preview.querySelector(
            CONTAINER_SELECTOR
        );

        if (container) {
            container.replaceChildren();
        }

        if (activePreview === preview) {
            activePreview = null;
        }
    }

    /**
     * Close the preview and release its iframe.
     */
    function closePreview(preview) {
        if (!preview) {
            return;
        }

        preview.open = false;

        removeFrame(preview);
    }

    /**
     * Display a local validation error.
     */
    function showError(container, message) {
        const error = document.createElement("p");

        error.className = "gdrive-preview-error";
        error.setAttribute("role", "status");
        error.textContent = message;

        container.replaceChildren(error);
    }

    /**
     * Create an iframe only when requested.
     */
    function createFrame(preview) {
        const container = preview.querySelector(
            CONTAINER_SELECTOR
        );

        if (!container) {
            console.warn(
                "[GDrive Preview] Frame container not found.",
                preview
            );

            return false;
        }

        const previewUrl = buildPreviewUrl(preview);

        if (!previewUrl) {
            showError(
                container,
                "Invalid Google Drive file ID."
            );

            return false;
        }

        const existingFrame = container.querySelector("iframe");

        if (existingFrame) {
            return true;
        }

        const iframe = document.createElement("iframe");

        iframe.title =
            preview.dataset.documentTitle ||
            "Google Drive Document Preview";

        iframe.src = previewUrl;

        iframe.setAttribute(
            "referrerpolicy",
            "strict-origin-when-cross-origin"
        );

        iframe.setAttribute("allow", "fullscreen");
        iframe.setAttribute("allowfullscreen", "");

        iframe.dataset.gdriveManaged = "true";

        container.replaceChildren(iframe);

        return true;
    }

    /**
     * Activate one preview and close all others.
     */
    function activatePreview(preview) {
        if (!preview.open || !isVisible(preview)) {
            closePreview(preview);
            return;
        }

        if (
            activePreview &&
            activePreview !== preview
        ) {
            closePreview(activePreview);
        }

        document
            .querySelectorAll(`${SELECTOR}[open]`)
            .forEach((otherPreview) => {
                if (otherPreview !== preview) {
                    closePreview(otherPreview);
                }
            });

        if (createFrame(preview)) {
            activePreview = preview;
        }
    }

    /**
     * Handle native details toggle events.
     *
     * Capture mode is used because toggle events
     * do not normally bubble.
     */
    function handleToggle(event) {
        const preview = event.target;

        if (
            !(preview instanceof HTMLDetailsElement) ||
            !preview.matches(SELECTOR)
        ) {
            return;
        }

        if (preview.open) {
            activatePreview(preview);
        } else {
            removeFrame(preview);
        }
    }

    /**
     * Clean up previews hidden or detached by
     * pagination, filtering, or DOM updates.
     */
    function reconcilePreviews() {
        reconciliationScheduled = false;

        if (
            activePreview &&
            (
                !activePreview.open ||
                !isVisible(activePreview)
            )
        ) {
            closePreview(activePreview);
        }

        document
            .querySelectorAll(SELECTOR)
            .forEach((preview) => {
                if (
                    !preview.open ||
                    !isVisible(preview)
                ) {
                    closePreview(preview);
                    return;
                }

                if (preview !== activePreview) {
                    closePreview(preview);
                }
            });
    }

    /**
     * Batch DOM reconciliation to avoid repeated
     * synchronous layout checks.
     */
    function scheduleReconciliation() {
        if (reconciliationScheduled) {
            return;
        }

        reconciliationScheduled = true;

        window.requestAnimationFrame(
            reconcilePreviews
        );
    }

    /**
     * Initialize the preview manager.
     */
    function initialize() {
        // Ensure no managed iframe loads on initialization.
        document
            .querySelectorAll(SELECTOR)
            .forEach(closePreview);

        document.addEventListener(
            "toggle",
            handleToggle,
            true
        );

        const observer = new MutationObserver(() => {
            scheduleReconciliation();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "class",
                "style",
                "hidden"
            ]
        });

        window.addEventListener(
            "resize",
            scheduleReconciliation,
            { passive: true }
        );

        window.addEventListener(
            "pagehide",
            () => {
                if (activePreview) {
                    closePreview(activePreview);
                }
            }
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }
})();