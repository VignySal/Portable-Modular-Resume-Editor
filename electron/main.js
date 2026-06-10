const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = !app.isPackaged;

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'Resume Editor',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  const menuTemplate = [
    {
      label: 'File',
      submenu: [
        {
          label: '设置',
          click: () => {
            mainWindow.webContents.send('open-settings');
          },
        },
        { type: 'separator' },
        { role: 'quit', label: '退出' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', label: '刷新' },
        { type: 'separator' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { role: 'resetZoom', label: '重置缩放' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' },
        { role: 'toggleDevTools', label: '开发者工具' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize', label: '最小化' },
        {
          label: '最大化',
          click: () => {
            if (mainWindow.isMaximized()) {
              mainWindow.unmaximize();
            } else {
              mainWindow.maximize();
            }
          },
        },
        { type: 'separator' },
        { role: 'close', label: '关闭' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// --- IPC: File operations for materials ---

const userDataRoot = isDev
  ? path.join(__dirname, '..', 'userData')
  : path.join(app.getPath('userData'), 'userData');
const binRoot = path.join(userDataRoot, 'bin');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

const builtInDirs = {
  experience: 'experiences',
  project: 'projects',
  research: 'research',
  education: 'education',
  reward: 'rewards',
  skill: 'skills',
};

const ALL_CATEGORY_DIRS = ['experiences', 'projects', 'research', 'education', 'rewards', 'skills'];

function getCustomCategoryDir(categoryId) {
  const ccPath = path.join(userDataRoot, 'custom_categories.json');
  try {
    if (fs.existsSync(ccPath)) {
      const cats = JSON.parse(fs.readFileSync(ccPath, 'utf-8'));
      const found = cats.find(c => c.id === categoryId);
      if (found && found.folderIndex != null) {
        return `customs_${found.folderIndex}`;
      }
    }
  } catch (e) { /* ignore */ }
  return 'customs';
}

function getAllCustomDirs() {
  const dirs = [];
  // legacy flat customs folder
  const legacyDir = path.join(userDataRoot, 'customs');
  if (fs.existsSync(legacyDir)) {
    dirs.push('customs');
  }
  // numbered customs_N folders
  const ccPath = path.join(userDataRoot, 'custom_categories.json');
  try {
    if (fs.existsSync(ccPath)) {
      const cats = JSON.parse(fs.readFileSync(ccPath, 'utf-8'));
      for (const c of cats) {
        if (c.folderIndex != null) {
          dirs.push(`customs_${c.folderIndex}`);
        }
      }
    }
  } catch (e) { /* ignore */ }
  return [...new Set(dirs)];
}

ipcMain.handle('load-materials', async () => {
  const materials = [];
  const allDirs = [...ALL_CATEGORY_DIRS, ...getAllCustomDirs()];

  for (const cat of allDirs) {
    const catDir = path.join(userDataRoot, cat);
    ensureDir(catDir);
    let files;
    try {
      files = fs.readdirSync(catDir).filter(f => f.endsWith('.json'));
    } catch (e) {
      continue;
    }
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(catDir, file), 'utf-8');
        materials.push(JSON.parse(raw));
      } catch (e) {
        console.error(`Failed to parse ${file}:`, e.message);
      }
    }
  }
  return materials;
});

ipcMain.handle('save-material', async (_event, material) => {
  const dirName = builtInDirs[material.category] || getCustomCategoryDir(material.category);
  const catDir = path.join(userDataRoot, dirName);
  ensureDir(catDir);
  const filePath = path.join(catDir, `${material.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(material, null, 2), 'utf-8');

  // Clean up stale copy in legacy customs/ folder if this is a custom category
  // that now has its own numbered folder
  if (!builtInDirs[material.category] && dirName !== 'customs') {
    const legacyPath = path.join(userDataRoot, 'customs', `${material.id}.json`);
    if (fs.existsSync(legacyPath)) {
      try { fs.unlinkSync(legacyPath); } catch (e) { /* ignore */ }
    }
  }

  return { success: true, path: filePath };
});

ipcMain.handle('delete-material', async (_event, material) => {
  const srcDirName = builtInDirs[material.category] || getCustomCategoryDir(material.category);
  const srcPath = path.join(userDataRoot, srcDirName, `${material.id}.json`);

  // Determine bin sub-directory: built-in maps directly, custom goes to 'customs'
  const binSubDir = builtInDirs[material.category] || 'customs';
  const binDir = path.join(binRoot, binSubDir);
  ensureDir(binDir);

  if (fs.existsSync(srcPath)) {
    const raw = fs.readFileSync(srcPath, 'utf-8');
    const data = JSON.parse(raw);
    data.deletedAt = new Date().toISOString();
    data.originalDir = srcDirName;

    // Store category name so it can be re-created on restore
    if (!builtInDirs[material.category]) {
      try {
        const ccPath = path.join(userDataRoot, 'custom_categories.json');
        if (fs.existsSync(ccPath)) {
          const cats = JSON.parse(fs.readFileSync(ccPath, 'utf-8'));
          const found = cats.find(c => c.id === material.category);
          if (found) {
            data.categoryName = found.name;
            data.folderIndex = found.folderIndex;
          }
        }
      } catch (e) { /* ignore */ }
    }

    fs.writeFileSync(path.join(binDir, `${material.id}.json`), JSON.stringify(data, null, 2), 'utf-8');
    fs.unlinkSync(srcPath);
  }
  return { success: true };
});

// --- IPC: Bin (recycle bin) operations ---

ipcMain.handle('load-bin-materials', async () => {
  const materials = [];
  const binDirs = [...ALL_CATEGORY_DIRS, 'customs'];

  for (const cat of binDirs) {
    const catDir = path.join(binRoot, cat);
    if (!fs.existsSync(catDir)) continue;
    let files;
    try {
      files = fs.readdirSync(catDir).filter(f => f.endsWith('.json'));
    } catch (e) {
      continue;
    }
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(catDir, file), 'utf-8');
        materials.push(JSON.parse(raw));
      } catch (e) {
        console.error(`Failed to parse bin file ${file}:`, e.message);
      }
    }
  }
  return materials.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
});

ipcMain.handle('restore-material', async (_event, material) => {
  const binSubDir = builtInDirs[material.category] || 'customs';
  const binPath = path.join(binRoot, binSubDir, `${material.id}.json`);

  if (!fs.existsSync(binPath)) {
    return { success: false };
  }

  const raw = fs.readFileSync(binPath, 'utf-8');
  const data = JSON.parse(raw);
  delete data.deletedAt;

  // Use originalDir from bin data so restore works even after the category was deleted
  const targetDir = data.originalDir || builtInDirs[material.category] || 'customs';
  delete data.originalDir;
  // Keep categoryName/folderIndex for frontend to re-create category if needed

  const targetDirPath = path.join(userDataRoot, targetDir);
  ensureDir(targetDirPath);

  fs.writeFileSync(path.join(targetDirPath, `${material.id}.json`), JSON.stringify(data, null, 2), 'utf-8');
  fs.unlinkSync(binPath);

  return { success: true };
});

ipcMain.handle('clear-bin', async () => {
  const binDirs = [...ALL_CATEGORY_DIRS, 'customs'];

  for (const cat of binDirs) {
    const catDir = path.join(binRoot, cat);
    if (!fs.existsSync(catDir)) continue;
    let files;
    try {
      files = fs.readdirSync(catDir).filter(f => f.endsWith('.json'));
    } catch (e) {
      continue;
    }
    for (const file of files) {
      try {
        fs.unlinkSync(path.join(catDir, file));
      } catch (e) {
        console.error(`Failed to delete bin file ${file}:`, e.message);
      }
    }
  }
  return { success: true };
});

// --- IPC: Personal Info persistence ---

const personalInfoPath = path.join(userDataRoot, 'personal_info.json');

ipcMain.handle('load-personal-info', async () => {
  try {
    if (fs.existsSync(personalInfoPath)) {
      const raw = fs.readFileSync(personalInfoPath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load personal info:', e.message);
  }
  return null;
});

ipcMain.handle('save-personal-info', async (_event, info) => {
  ensureDir(userDataRoot);
  fs.writeFileSync(personalInfoPath, JSON.stringify(info, null, 2), 'utf-8');
  return { success: true };
});

// --- IPC: Custom Categories persistence ---

const customCategoriesPath = path.join(userDataRoot, 'custom_categories.json');

ipcMain.handle('load-custom-categories', async () => {
  try {
    if (fs.existsSync(customCategoriesPath)) {
      const raw = fs.readFileSync(customCategoriesPath, 'utf-8');
      const cats = JSON.parse(raw);
      // Migrate: ensure every category has a folderIndex
      let maxIdx = 0;
      let needsSave = false;
      for (const c of cats) {
        if (c.folderIndex != null) {
          if (c.folderIndex > maxIdx) maxIdx = c.folderIndex;
        }
      }
      for (const c of cats) {
        if (c.folderIndex == null) {
          c.folderIndex = ++maxIdx;
          needsSave = true;
        }
      }
      if (needsSave) {
        fs.writeFileSync(customCategoriesPath, JSON.stringify(cats, null, 2), 'utf-8');
      }
      return cats;
    }
  } catch (e) {
    console.error('Failed to load custom categories:', e.message);
  }
  return [];
});

ipcMain.handle('save-custom-categories', async (_event, categories) => {
  ensureDir(userDataRoot);
  fs.writeFileSync(customCategoriesPath, JSON.stringify(categories, null, 2), 'utf-8');
  return { success: true };
});

// --- IPC: Resume save/load/delete ---

const savedResumesRoot = isDev
  ? path.join(__dirname, '..', 'savedResumes')
  : path.join(app.getPath('userData'), 'savedResumes');

function ensureSavedResumesDir() {
  if (!fs.existsSync(savedResumesRoot)) {
    fs.mkdirSync(savedResumesRoot, { recursive: true });
  }
}

function sanitizeFileName(name) {
  return name.replace(/[<>:"/\\|?*]/g, '_').trim() || 'untitled';
}

ipcMain.handle('save-resume', async (_event, name, data) => {
  ensureSavedResumesDir();
  const safeName = sanitizeFileName(name);

  // Look for an existing resume by resumeId — if found, overwrite it
  let fileName = null;
  const files = fs.readdirSync(savedResumesRoot).filter(f => f.endsWith('.json'));
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(savedResumesRoot, file), 'utf-8');
      const existing = JSON.parse(raw);
      if (data.resumeId && existing.resumeId === data.resumeId) {
        fileName = file;
        break;
      }
    } catch (e) {
      // ignore unparseable files
    }
  }

  // Otherwise generate a new unique filename
  if (!fileName) {
    fileName = `${safeName}.json`;
    let counter = 1;
    while (fs.existsSync(path.join(savedResumesRoot, fileName))) {
      fileName = `${safeName}_${counter}.json`;
      counter++;
    }
  }

  const savedResume = {
    ...data,
    name,
    fileName,
    savedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(savedResumesRoot, fileName), JSON.stringify(savedResume, null, 2), 'utf-8');
  return { success: true, fileName };
});

ipcMain.handle('load-resumes', async () => {
  ensureSavedResumesDir();
  const files = fs.readdirSync(savedResumesRoot).filter(f => f.endsWith('.json'));
  const resumes = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(savedResumesRoot, file), 'utf-8');
      resumes.push(JSON.parse(raw));
    } catch (e) {
      console.error(`Failed to parse ${file}:`, e.message);
    }
  }
  return resumes.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
});

ipcMain.handle('delete-resume', async (_event, fileName) => {
  const filePath = path.join(savedResumesRoot, sanitizeFileName(fileName));
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return { success: true };
});

ipcMain.handle('rename-resume', async (_event, fileName, newName) => {
  const filePath = path.join(savedResumesRoot, sanitizeFileName(fileName));
  if (!fs.existsSync(filePath)) {
    throw new Error('File not found');
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const resume = JSON.parse(raw);
  resume.name = newName;
  fs.writeFileSync(filePath, JSON.stringify(resume, null, 2), 'utf-8');
  return { success: true };
});

// --- IPC: App Config ---

const configPath = path.join(userDataRoot, 'config.json');

function loadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    }
  } catch (e) {
    console.error('Failed to load config:', e.message);
  }
  return {};
}

ipcMain.handle('load-config', async () => {
  return loadConfig();
});

ipcMain.handle('save-config', async (_event, config) => {
  ensureDir(userDataRoot);
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  return { success: true };
});

ipcMain.handle('pick-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择默认保存位置',
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

// --- IPC: PDF Export ---

let printWindow = null;

ipcMain.handle('export-pdf', async (_event, resumeData) => {
  const config = loadConfig();
  const exportsRoot = config.defaultSavePath || (isDev
    ? path.join(__dirname, '..', 'exports')
    : path.join(app.getPath('userData'), 'exports'));
  ensureDir(exportsRoot);
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: '导出 PDF',
    defaultPath: path.join(exportsRoot, `resume_${Date.now()}.pdf`),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });

  if (canceled || !filePath) {
    return { success: false, canceled: true };
  }

  // Write resume data to a temp file so the print page can read it
  const dataPath = path.join(userDataRoot, '_print_data.json');
  fs.writeFileSync(dataPath, JSON.stringify(resumeData), 'utf-8');

  const printUrl = isDev
    ? `http://localhost:5173/print.html?data=${encodeURIComponent(dataPath)}`
    : `file://${path.join(__dirname, '..', 'dist', 'print.html')}?data=${encodeURIComponent(dataPath)}`;

  printWindow = new BrowserWindow({
    width: 800,
    height: 1100,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'print-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  try {
    await printWindow.loadURL(printUrl);

    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Print page timed out')), 15000);
      ipcMain.once('print-ready', () => {
        clearTimeout(timeout);
        resolve();
      });
    });

    const pdfData = await printWindow.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
    });

    fs.writeFileSync(filePath, pdfData);
    return { success: true, path: filePath };
  } finally {
    if (printWindow) {
      printWindow.close();
      printWindow = null;
    }
    try { fs.unlinkSync(dataPath); } catch (_) { /* ignore */ }
  }
});

// Print window calls this with the data file path
ipcMain.handle('get-print-data', async (_event, dataPath) => {
  const raw = fs.readFileSync(dataPath, 'utf-8');
  return JSON.parse(raw);
});

ipcMain.handle('open-file', async (_event, filePath) => {
  return shell.openPath(filePath);
});

ipcMain.handle('open-folder', async (_event, filePath) => {
  shell.showItemInFolder(filePath);
});

// --- IPC: Preview Settings persistence ---

const previewSettingsPath = path.join(userDataRoot, 'preview_settings.json');

ipcMain.handle('load-preview-settings', async () => {
  try {
    if (fs.existsSync(previewSettingsPath)) {
      const raw = fs.readFileSync(previewSettingsPath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load preview settings:', e.message);
  }
  return null;
});

ipcMain.handle('save-preview-settings', async (_event, settings) => {
  ensureDir(userDataRoot);
  fs.writeFileSync(previewSettingsPath, JSON.stringify(settings, null, 2), 'utf-8');
  return { success: true };
});

ipcMain.handle('sync-material-to-resumes', async (_event, materialId, updates) => {
  if (!fs.existsSync(savedResumesRoot)) return { updated: 0 };
  const files = fs.readdirSync(savedResumesRoot).filter(f => f.endsWith('.json'));
  let updated = 0;
  for (const file of files) {
    const filePath = path.join(savedResumesRoot, file);
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      let changed = false;
      for (const item of data.canvasItems || []) {
        if (item.materialId === materialId) {
          Object.assign(item, updates);
          changed = true;
        }
      }
      if (changed) {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
        updated++;
      }
    } catch (_) { /* skip corrupt files */ }
  }
  return { updated };
});

ipcMain.handle('pick-image-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择背景图片',
    properties: ['openFile'],
    filters: [{ name: '图片文件', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  try {
    const data = await fs.promises.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
    const mime = mimeMap[ext] || 'image/png';
    const dataUrl = `data:${mime};base64,${data.toString('base64')}`;
    return { filePath, dataUrl };
  } catch (err) {
    console.error('Failed to read image:', err);
    return null;
  }
});

ipcMain.handle('read-image-as-data-url', async (_event, filePath) => {
  try {
    const data = await fs.promises.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
    const mime = mimeMap[ext] || 'image/png';
    return `data:${mime};base64,${data.toString('base64')}`;
  } catch (err) {
    console.error('Failed to read image as data URL:', err);
    return null;
  }
});
