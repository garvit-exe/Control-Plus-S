# Download Manager Pro (Chrome Extension)

![Demo screenshot](media/demo.png)

> A sleek, feature-rich download manager for Chrome — view, control, and organize your downloads from a beautiful popup UI.

This repository contains a lightweight Chrome extension that surfaces your browser downloads in a compact popup. It includes filtering, sorting, batch actions, progress visualization, speed/time-remaining estimates, and basic theming.

---

## Contents

- `manifest.json` — Chrome extension manifest (v3) and permissions (downloads, storage).
- `popup.html` — Popup UI.
- `styles.css` — Styles for the popup.
- `popup.js` — Main frontend logic (DownloadManager) that talks to `chrome.downloads` and powers the UI.
- `icons/` — Folder for extension icons (`icon16.png`, `icon48.png`, `icon128.png`).

---

## Features

- Shows all downloads with filename, type, size, and start date
- Live progress bar for in-progress downloads
- Speed and estimated time remaining (calculated from bytes received over sampling)
- Filter tabs: All, In Progress, Completed, Failed
- File type filtering (images, documents, videos, audio, archives, other)
- Sorting by date, name, and size (ascending/descending)
- Batch selection and actions: pause, resume, cancel, delete
- Single-item actions: open, show in folder, retry, delete, view details
- Dark/light theme toggle (persisted in localStorage)
- Notifications for actions (inline in the popup)

## Permissions

This extension uses the following Chrome extension APIs and permissions (declared in `manifest.json`):

- `downloads` — to list and control downloads (pause/resume/cancel/open/show/erase).
- `storage` — to persist simple preferences (e.g., theme).

No remote network calls or external services are used by default.

---

## Quick start — load locally in Chrome

1. Clone this repository on your local machine.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select the extension folder.
5. The extension icon should appear in the toolbar. Pin the extension and click it to open the popup.

If the popup doesn't render as expected, open the popup, right-click inside it and choose **Inspect** to see the console and debug errors.

---

## Usage notes

- The popup reads downloads via the `chrome.downloads` API. Downloads created outside the browser or removed from history may not appear.
- Speed and time-remaining are estimated by sampling bytes received between periodic refreshes; short-lived downloads may show `--` or `0 B/s`.
- The popup registers `chrome.downloads` listeners for live updates and also refreshes periodically while the popup is open.

### DOM and HTML expectations

`popup.js` expects certain DOM elements to exist in `popup.html` (IDs used in the script):

- `downloadsContainer` — container for download items
- `emptyState` — empty-state view when no downloads match the filters
- `notificationContainer` — area for inline notifications
- `searchInput`, `clearSearch` — search field and clear button
- `sortBtn`, `sortMenu`, `currentSort` — sort dropdown/button
- `fileTypeBtn`, `fileTypeMenu`, `currentFileType` — file-type dropdown/button
- `selectAllBtn`, `batchActions`, `selectedCount` — batch selection controls
- `clearCompletedBtn` — button to erase completed downloads
- `themeToggle` — theme toggle button

---

## Troubleshooting

- Missing icons: If Chrome shows missing resource warnings, ensure the `icons/` folder contains the required PNGs and the manifest paths match.
- `chrome` API not found: When testing `popup.js` outside of the extension (e.g., in a normal browser tab), the `chrome.downloads` API is not available. Load the extension via `chrome://extensions` to test it.
- Runtime errors in popup: Open the popup, right-click → Inspect → Console to view errors. Common issues are mismatched DOM IDs or permission prompts.

---

## Development & Testing

- To iterate quickly, keep Developer mode enabled and click **Reload** in `chrome://extensions` after edits.
- Use the popup DevTools to step through code and inspect the DOM.
- Example: modify `popup.html` to add mock HTML elements with the IDs listed in the "DOM and HTML expectations" section to test layout without the downloads API.

## Contributing

Contributions are welcome. Please file issues or PRs for bug fixes, accessibility improvements, or new features (e.g., grouping downloads, persistent DB storage, integration with external services).

## License

This project is unlicensed.
