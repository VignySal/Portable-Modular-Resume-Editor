const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadMaterials: () => ipcRenderer.invoke('load-materials'),
  saveMaterial: (material) => ipcRenderer.invoke('save-material', material),
  deleteMaterial: (material) => ipcRenderer.invoke('delete-material', material),
  exportPDF: (resumeData) => ipcRenderer.invoke('export-pdf', resumeData),
  loadPersonalInfo: () => ipcRenderer.invoke('load-personal-info'),
  savePersonalInfo: (info) => ipcRenderer.invoke('save-personal-info', info),
  loadCustomCategories: () => ipcRenderer.invoke('load-custom-categories'),
  saveCustomCategories: (categories) => ipcRenderer.invoke('save-custom-categories', categories),
  saveResume: (name, data) => ipcRenderer.invoke('save-resume', name, data),
  loadResumes: () => ipcRenderer.invoke('load-resumes'),
  deleteResume: (fileName) => ipcRenderer.invoke('delete-resume', fileName),
  renameResume: (fileName, newName) => ipcRenderer.invoke('rename-resume', fileName, newName),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  openFolder: (filePath) => ipcRenderer.invoke('open-folder', filePath),
  syncMaterialToResumes: (materialId, updates) => ipcRenderer.invoke('sync-material-to-resumes', materialId, updates),
  loadBinMaterials: () => ipcRenderer.invoke('load-bin-materials'),
  restoreMaterial: (material) => ipcRenderer.invoke('restore-material', material),
  clearBin: () => ipcRenderer.invoke('clear-bin'),
  loadPreviewSettings: () => ipcRenderer.invoke('load-preview-settings'),
  savePreviewSettings: (settings) => ipcRenderer.invoke('save-preview-settings', settings),
  pickImageFile: () => ipcRenderer.invoke('pick-image-file'),
  readImageAsDataUrl: (filePath) => ipcRenderer.invoke('read-image-as-data-url', filePath),
  loadConfig: () => ipcRenderer.invoke('load-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  pickDirectory: () => ipcRenderer.invoke('pick-directory'),
  onOpenSettings: (callback) => {
    ipcRenderer.on('open-settings', callback);
    return () => ipcRenderer.removeListener('open-settings', callback);
  },
});
