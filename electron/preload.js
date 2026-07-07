/**
 * Electron Preload Script
 * Exposes a safe, sandboxed bridge (window.electronAPI) to the renderer process.
 * Only specific, whitelisted APIs are exposed — no direct Node access.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // App information
  getVersion: () => ipcRenderer.invoke('app:version'),
  getAppName: () => ipcRenderer.invoke('app:name'),

  // File dialogs
  showSaveDialog: (options) => ipcRenderer.invoke('dialog:save', options),
  showOpenDialog: (options) => ipcRenderer.invoke('dialog:open', options),

  // File system (write only to user-selected paths)
  writeFile: (filePath, data) => ipcRenderer.invoke('fs:writeFile', filePath, data),

  // Platform detection
  isElectron: true,
  platform: process.platform
});
