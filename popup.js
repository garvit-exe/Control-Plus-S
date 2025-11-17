// popup.js
class DownloadManager {
    constructor() {
        this.downloads = [];
        this.downloadSpeeds = {}; // For tracking download speed
        this.currentFilter = "all";
        this.currentSort = "date-desc";
        this.currentFileType = "all";
        this.searchQuery = "";
        this.selectedItems = new Set();
        this.theme = localStorage.getItem("theme") || "light";

        this.init();
    }

    init() {
        this.setupTheme();
        this.setupEventListeners();
        this.loadDownloads();
        this.startAutoRefresh();
    }

    // Theme Management
    setupTheme() {
        document.documentElement.setAttribute("data-theme", this.theme);
    }

    toggleTheme() {
        this.theme = this.theme === "light" ? "dark" : "light";
        localStorage.setItem("theme", this.theme);
        document.documentElement.setAttribute("data-theme", this.theme);
    }

    // Event Listeners
    setupEventListeners() {
        // Theme toggle
        const themeToggle = document.getElementById("themeToggle");
        if (themeToggle)
            themeToggle.addEventListener("click", () => {
                this.toggleTheme();
            });

        // Search
        const searchInput = document.getElementById("searchInput");
        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                this.searchQuery = e.target.value.toLowerCase();
                const clearBtn = document.getElementById("clearSearch");
                if (clearBtn)
                    clearBtn.style.display = this.searchQuery ? "flex" : "none";
                this.renderDownloads();
            });

            const clearSearch = document.getElementById("clearSearch");
            if (clearSearch)
                clearSearch.addEventListener("click", () => {
                    searchInput.value = "";
                    this.searchQuery = "";
                    clearSearch.style.display = "none";
                    this.renderDownloads();
                });
        }

        // Filter tabs
        document.querySelectorAll(".tab-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                document
                    .querySelectorAll(".tab-btn")
                    .forEach((b) => b.classList.remove("active"));
                e.currentTarget.classList.add("active");
                this.currentFilter = e.currentTarget.dataset.filter;
                this.renderDownloads();
            });
        });

        // Sort dropdown
        const sortBtn = document.getElementById("sortBtn");
        if (sortBtn) {
            sortBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const menu = document.getElementById("sortMenu");
                if (menu) menu.classList.toggle("show");
            });
        }

        document
            .querySelectorAll("#sortMenu .dropdown-item")
            .forEach((item) => {
                item.addEventListener("click", (e) => {
                    this.currentSort = e.target.dataset.sort;
                    const currentSort = document.getElementById("currentSort");
                    if (currentSort)
                        currentSort.textContent = e.target.textContent;
                    const menu = document.getElementById("sortMenu");
                    if (menu) menu.classList.remove("show");
                    this.renderDownloads();
                });
            });

        // File type dropdown
        const fileTypeBtn = document.getElementById("fileTypeBtn");
        if (fileTypeBtn) {
            fileTypeBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const menu = document.getElementById("fileTypeMenu");
                if (menu) menu.classList.toggle("show");
            });
        }

        document
            .querySelectorAll("#fileTypeMenu .dropdown-item")
            .forEach((item) => {
                item.addEventListener("click", (e) => {
                    this.currentFileType = e.target.dataset.type;
                    const currentFileType =
                        document.getElementById("currentFileType");
                    if (currentFileType)
                        currentFileType.textContent = e.target.textContent;
                    const menu = document.getElementById("fileTypeMenu");
                    if (menu) menu.classList.remove("show");
                    this.renderDownloads();
                });
            });

        // Close dropdowns when clicking outside
        document.addEventListener("click", () => {
            document.querySelectorAll(".dropdown-menu").forEach((menu) => {
                menu.classList.remove("show");
            });
        });

        // Select all
        const selectAllBtn = document.getElementById("selectAllBtn");
        if (selectAllBtn)
            selectAllBtn.addEventListener("click", () =>
                this.toggleSelectAll()
            );

        // Clear completed
        const clearCompletedBtn = document.getElementById("clearCompletedBtn");
        if (clearCompletedBtn)
            clearCompletedBtn.addEventListener("click", () =>
                this.clearCompleted()
            );

        // Batch actions
        const batchPauseBtn = document.getElementById("batchPauseBtn");
        if (batchPauseBtn)
            batchPauseBtn.addEventListener("click", () =>
                this.batchAction("pause")
            );
        const batchResumeBtn = document.getElementById("batchResumeBtn");
        if (batchResumeBtn)
            batchResumeBtn.addEventListener("click", () =>
                this.batchAction("resume")
            );
        const batchCancelBtn = document.getElementById("batchCancelBtn");
        if (batchCancelBtn)
            batchCancelBtn.addEventListener("click", () =>
                this.batchAction("cancel")
            );
        const batchDeleteBtn = document.getElementById("batchDeleteBtn");
        if (batchDeleteBtn)
            batchDeleteBtn.addEventListener("click", () =>
                this.batchAction("delete")
            );
    }

    // Load Downloads from Chrome API
    async loadDownloads() {
        if (!chrome || !chrome.downloads || !chrome.downloads.search) return;
        chrome.downloads.search({}, (items) => {
            this.updateDownloadSpeeds(items);
            this.downloads = items.map((item) => ({
                ...item,
                filename: (item.filename || "").split(/[\\\/]/).pop(), // Handle both Windows and Unix paths
            }));
            this.renderDownloads();
            this.updateCounts();
        });
    }

    // Filter and Sort Downloads
    getFilteredDownloads() {
        let filtered = [...this.downloads];

        // Status filter
        if (this.currentFilter !== "all") {
            const filterMap = {
                in_progress: (d) => d.state === "in_progress",
                completed: (d) => d.state === "complete",
                failed: (d) => d.state === "interrupted",
            };
            filtered = filtered.filter(filterMap[this.currentFilter]);
        }

        // File type filter
        if (this.currentFileType !== "all") {
            filtered = filtered.filter(
                (d) => this.getFileType(d.filename) === this.currentFileType
            );
        }

        // Search filter
        if (this.searchQuery) {
            filtered = filtered.filter((d) =>
                (d.filename || "").toLowerCase().includes(this.searchQuery)
            );
        }

        // Sorting
        filtered.sort((a, b) => {
            switch (this.currentSort) {
                case "date-desc":
                    return new Date(b.startTime) - new Date(a.startTime);
                case "date-asc":
                    return new Date(a.startTime) - new Date(b.startTime);
                case "name-asc":
                    return (a.filename || "").localeCompare(b.filename || "");
                case "name-desc":
                    return (b.filename || "").localeCompare(a.filename || "");
                case "size-desc":
                    return (b.totalBytes || 0) - (a.totalBytes || 0);
                case "size-asc":
                    return (a.totalBytes || 0) - (b.totalBytes || 0);
                default:
                    return 0;
            }
        });

        return filtered;
    }

    // Render Downloads
    renderDownloads() {
        const container = document.getElementById("downloadsContainer");
        const emptyState = document.getElementById("emptyState");
        const filtered = this.getFilteredDownloads();

        // Use a document fragment for performance
        const fragment = document.createDocumentFragment();

        if (filtered.length === 0) {
            if (emptyState) emptyState.style.display = "flex";
        } else {
            if (emptyState) emptyState.style.display = "none";
            filtered.forEach((download) => {
                const element = this.createDownloadElement(download);
                fragment.appendChild(element);
            });
        }

        if (container) {
            container.innerHTML = ""; // Clear previous content
            container.appendChild(fragment);
        }
    }

    // Create Download Element
    createDownloadElement(download) {
        const div = document.createElement("div");
        div.className = "download-item";
        div.dataset.id = download.id;
        if (this.selectedItems.has(download.id)) {
            div.classList.add("selected");
        }

        const fileType = this.getFileType(download.filename || "");
        const fileIcon = this.getFileIcon(fileType);
        const status = this.getStatus(download);
        const progress = this.getProgress(download);
        const speed = this.getSpeed(download.id);
        const timeRemaining = this.getTimeRemaining(download, speed);

        const isInProgress = download.state === "in_progress";

        div.innerHTML = `
            <div class="download-header">
                <input type="checkbox" class="download-checkbox" data-id="${
                    download.id
                }" ${this.selectedItems.has(download.id) ? "checked" : ""}>
                <div class="file-icon ${fileType}">${fileIcon}</div>
                <div class="download-info">
                    <div class="download-name" title="${download.filename}">${
            download.filename
        }</div>
                    <div class="download-meta">
                        <span class="status-badge ${
                            status.class
                        }"><span class="status-dot"></span>${status.text}</span>
                        <span>${this.formatFileSize(download.totalBytes)}</span>
                        ${
                            download.startTime
                                ? `<span>${this.formatDate(
                                      download.startTime
                                  )}</span>`
                                : ""
                        }
                    </div>
                </div>
            </div>
            ${
                isInProgress
                    ? `
                <div class="progress-container">
                    <div class="progress-info">
                        <span>${progress}%</span>
                        <span>${this.formatSpeed(
                            speed
                        )} &bull; ${timeRemaining}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>
                </div>
            `
                    : ""
            }
            <div class="download-actions">${this.getActionButtons(
                download
            )}</div>
            <div class="download-details" id="details-${download.id}">
                ${
                    download.filename
                        ? `<div class="detail-row"><span class="detail-label">Location:</span><span class="detail-value">${download.filename}</span></div>`
                        : ""
                }
                ${
                    download.url
                        ? `<div class="detail-row"><span class="detail-label">URL:</span><span class="detail-value detail-url" title="${
                              download.url
                          }">${this.truncateUrl(download.url)}</span></div>`
                        : ""
                }
                ${
                    download.mime
                        ? `<div class="detail-row"><span class="detail-label">Type:</span><span class="detail-value">${download.mime}</span></div>`
                        : ""
                }
                ${
                    download.error
                        ? `<div class="error-message">Error: ${download.error}</div>`
                        : ""
                }
            </div>
        `;

        this.attachActionListeners(div, download);
        return div;
    }

    attachActionListeners(element, download) {
        const checkbox = element.querySelector(".download-checkbox");
        if (checkbox)
            checkbox.addEventListener("change", () =>
                this.toggleSelection(download.id)
            );
        element.querySelectorAll(".action-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const actionMap = {
                    pause: () => chrome.downloads.pause(download.id),
                    resume: () => chrome.downloads.resume(download.id),
                    cancel: () => chrome.downloads.cancel(download.id),
                    retry: () =>
                        chrome.downloads.download({ url: download.url }),
                    open: () => chrome.downloads.open(download.id),
                    show: () => chrome.downloads.show(download.id),
                    delete: () => this.deleteDownload(download.id),
                    details: () => this.toggleDetails(download.id),
                };
                if (actionMap[action]) actionMap[action]();
            });
        });
    }

    getActionButtons(download) {
        let buttons = "";
        if (download.state === "in_progress") {
            buttons += download.paused
                ? `<button class="action-btn primary" data-action="resume">Resume</button>`
                : `<button class="action-btn" data-action="pause">Pause</button>`;
            buttons += `<button class="action-btn danger" data-action="cancel">Cancel</button>`;
        } else if (download.state === "complete") {
            buttons += `<button class="action-btn primary" data-action="open">Open</button>`;
            buttons += `<button class="action-btn" data-action="show">Show in Folder</button>`;
        } else if (download.state === "interrupted") {
            buttons += `<button class="action-btn primary" data-action="retry">Retry</button>`;
        }
        buttons += `<button class="action-btn" data-action="details">Details</button>`;
        buttons += `<button class="action-btn danger" data-action="delete">Delete</button>`;
        return buttons;
    }

    deleteDownload(id) {
        if (!chrome || !chrome.downloads || !chrome.downloads.erase) return;
        chrome.downloads.erase({ id }, () => {
            this.selectedItems.delete(id);
            this.showNotification("Download removed from history.", "info");
            this.loadDownloads();
        });
    }

    toggleDetails(id) {
        const el = document.getElementById(`details-${id}`);
        if (el) el.classList.toggle("show");
    }

    // Selection and Batch Actions
    toggleSelection(id) {
        if (this.selectedItems.has(id)) this.selectedItems.delete(id);
        else this.selectedItems.add(id);
        this.updateSelectionUI();
    }

    toggleSelectAll() {
        const filteredIds = this.getFilteredDownloads().map((d) => d.id);
        const allSelected =
            filteredIds.length > 0 &&
            filteredIds.every((id) => this.selectedItems.has(id));
        if (allSelected) {
            filteredIds.forEach((id) => this.selectedItems.delete(id));
        } else {
            filteredIds.forEach((id) => this.selectedItems.add(id));
        }
        this.updateSelectionUI();
    }

    updateSelectionUI() {
        const batchActions = document.getElementById("batchActions");
        if (batchActions) {
            if (this.selectedItems.size > 0) {
                batchActions.style.display = "flex";
                const selectedCount = document.getElementById("selectedCount");
                if (selectedCount)
                    selectedCount.textContent = this.selectedItems.size;
            } else {
                batchActions.style.display = "none";
            }
        }
        this.renderDownloads(); // Re-render to update selection styles
    }

    batchAction(action) {
        const selectedIds = Array.from(this.selectedItems);
        selectedIds.forEach((id) => {
            const download = this.downloads.find((d) => d.id === id);
            if (!download) return;

            if (
                action === "pause" &&
                download.state === "in_progress" &&
                !download.paused
            )
                chrome.downloads.pause(id);
            if (
                action === "resume" &&
                download.state === "in_progress" &&
                download.paused
            )
                chrome.downloads.resume(id);
            if (action === "cancel" && download.state === "in_progress")
                chrome.downloads.cancel(id);
            if (action === "delete") this.deleteDownload(id);
        });
        if (action !== "delete")
            this.showNotification(
                `${selectedIds.length} items updated.`,
                "info"
            );
        this.selectedItems.clear();
        this.updateSelectionUI();
    }

    clearCompleted() {
        const completed = this.downloads.filter((d) => d.state === "complete");
        if (completed.length > 0) {
            completed.forEach((d) => chrome.downloads.erase({ id: d.id }));
            this.showNotification(
                `Cleared ${completed.length} completed downloads.`,
                "success"
            );
            this.loadDownloads();
        }
    }

    // Updates and Timers
    updateCounts() {
        const countAll = document.getElementById("countAll");
        if (countAll) countAll.textContent = this.downloads.length;
        const countProgress = document.getElementById("countProgress");
        if (countProgress)
            countProgress.textContent = this.downloads.filter(
                (d) => d.state === "in_progress"
            ).length;
        const countCompleted = document.getElementById("countCompleted");
        if (countCompleted)
            countCompleted.textContent = this.downloads.filter(
                (d) => d.state === "complete"
            ).length;
        const countFailed = document.getElementById("countFailed");
        if (countFailed)
            countFailed.textContent = this.downloads.filter(
                (d) => d.state === "interrupted"
            ).length;
    }

    startAutoRefresh() {
        if (chrome && chrome.downloads) {
            // Listen for changes instead of polling for better performance
            chrome.downloads.onCreated.addListener(() => this.loadDownloads());
            chrome.downloads.onChanged.addListener(() => this.loadDownloads());
            chrome.downloads.onErased.addListener(() => this.loadDownloads());
        }

        // Also refresh periodically when the popup is open
        setInterval(() => this.loadDownloads(), 1000);
    }

    // Utility Functions (Completed)
    getStatus(download) {
        if (!download) return { text: "Unknown", class: "other" };
        if (download.state === "in_progress") {
            return download.paused
                ? { text: "Paused", class: "paused" }
                : { text: "Downloading", class: "in-progress" };
        }
        if (download.state === "complete")
            return { text: "Completed", class: "completed" };
        if (download.state === "interrupted")
            return { text: "Failed", class: "failed" };
        return { text: "Unknown", class: "other" };
    }

    getProgress(download) {
        if (!download || !download.totalBytes || download.totalBytes <= 0)
            return 0;
        return Math.floor((download.bytesReceived / download.totalBytes) * 100);
    }

    updateDownloadSpeeds(items) {
        const now = Date.now();
        items.forEach((item) => {
            if (item.state === "in_progress" && !item.paused) {
                const last = this.downloadSpeeds[item.id];
                if (last) {
                    const timeDiff = (now - last.timestamp) / 1000;
                    if (timeDiff > 0) {
                        const bytesDiff =
                            (item.bytesReceived || 0) -
                            (last.bytesReceived || 0);
                        const speed = bytesDiff / timeDiff;
                        this.downloadSpeeds[item.id].speed = speed;
                    }
                }
                this.downloadSpeeds[item.id] = {
                    ...this.downloadSpeeds[item.id],
                    bytesReceived: item.bytesReceived,
                    timestamp: now,
                };
            }
        });
    }

    getSpeed(id) {
        return this.downloadSpeeds[id] ? this.downloadSpeeds[id].speed || 0 : 0;
    }

    getTimeRemaining(download, speed) {
        if (
            !download ||
            download.state !== "in_progress" ||
            download.paused ||
            speed <= 0
        ) {
            return "--";
        }
        const remainingBytes =
            (download.totalBytes || 0) - (download.bytesReceived || 0);
        if (remainingBytes <= 0) return "0s";
        const seconds = Math.round(remainingBytes / speed);
        if (seconds < 60) return `${seconds}s`;
        if (seconds < 3600)
            return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
        return `${Math.floor(seconds / 3600)}h ${Math.floor(
            (seconds % 3600) / 60
        )}m`;
    }

    formatFileSize(bytes) {
        if (!bytes && bytes !== 0) return "N/A";
        if (bytes === 0) return "0 B";
        const k = 1024;
        const sizes = ["B", "KB", "MB", "GB", "TB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    }

    formatSpeed(bytesPerSecond) {
        if (!bytesPerSecond || bytesPerSecond < 1) return "0 B/s";
        const speed = this.formatFileSize(bytesPerSecond);
        return `${speed}/s`;
    }

    formatDate(isoString) {
        if (!isoString) return "";
        const date = new Date(isoString);
        return date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    truncateUrl(url, length = 60) {
        if (!url) return "";
        if (url.length <= length) return url;
        return url.substring(0, length) + "...";
    }

    getFileType(filename) {
        const ext = (filename || "").split(".").pop().toLowerCase();
        const types = {
            documents: [
                "pdf",
                "doc",
                "docx",
                "txt",
                "xls",
                "xlsx",
                "ppt",
                "pptx",
            ],
            images: ["jpg", "jpeg", "png", "gif", "bmp", "svg", "webp"],
            videos: ["mp4", "mkv", "mov", "avi", "webm"],
            audio: ["mp3", "wav", "flac", "aac", "ogg"],
            archives: ["zip", "rar", "7z", "tar", "gz"],
        };
        for (const [type, exts] of Object.entries(types)) {
            if (exts.includes(ext)) return type;
        }
        return "other";
    }

    getFileIcon(type) {
        const icons = {
            documents: "📄",
            images: "🖼️",
            videos: "🎬",
            audio: "🎵",
            archives: "📦",
            other: "📁",
        };
        return icons[type] || icons.other;
    }

    showNotification(message, type = "info") {
        const container = document.getElementById("notificationContainer");
        if (!container) return;
        const notif = document.createElement("div");
        notif.className = `notification ${type}`;
        notif.innerHTML = `
            <div class="notification-content">
                <p class="notification-message">${message}</p>
            </div>
            <button class="notification-close">&times;</button>
        `;
        container.appendChild(notif);
        const closeBtn = notif.querySelector(".notification-close");
        if (closeBtn) closeBtn.addEventListener("click", () => notif.remove());
        setTimeout(() => notif.remove(), 4000);
    }
}

// Initialize the Download Manager when the popup is loaded
document.addEventListener("DOMContentLoaded", () => new DownloadManager());
