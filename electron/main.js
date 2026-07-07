const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Keep a global reference of the window object
let mainWindow;
let splashWindow;

// App configuration
const APP_CONFIG = {
  title: 'Samagra Dashboard Generator',
  width: 1440,
  height: 900,
  minWidth: 1024,
  minHeight: 700
};

// ──────────────────────────────────────────────
//  SPLASH SCREEN
// ──────────────────────────────────────────────
function createSplashScreen() {
  splashWindow = new BrowserWindow({
    width: 520,
    height: 320,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
  splashWindow.show();
}

// ──────────────────────────────────────────────
//  MAIN WINDOW
// ──────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: APP_CONFIG.width,
    height: APP_CONFIG.height,
    minWidth: APP_CONFIG.minWidth,
    minHeight: APP_CONFIG.minHeight,
    title: APP_CONFIG.title,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false,
    center: true,
    backgroundColor: '#0b1e47',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false,      // Allow loading local files & CDN resources
      allowRunningInsecureContent: false
    }
  });

  // Load the app's main HTML file
  const indexPath = path.join(__dirname, '..', 'index.html');
  mainWindow.loadFile(indexPath);

  // Build native menu
  buildApplicationMenu();

  // Show main window once ready; close splash
  mainWindow.once('ready-to-show', () => {
    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.close();
        splashWindow = null;
      }
      mainWindow.show();
      mainWindow.focus();
    }, 1800); // Minimum splash display time
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open external links in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });
}

// ──────────────────────────────────────────────
//  NATIVE APPLICATION MENU
// ──────────────────────────────────────────────
function buildApplicationMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open GP Data File…',
          accelerator: 'CmdOrCtrl+1',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("fileGP").click()')
        },
        {
          label: 'Open Ward Data File…',
          accelerator: 'CmdOrCtrl+2',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("fileWard").click()')
        },
        {
          label: 'Open Local Body File…',
          accelerator: 'CmdOrCtrl+3',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("fileLocalBody").click()')
        },
        { type: 'separator' },
        {
          label: 'Load Sample Data',
          accelerator: 'CmdOrCtrl+D',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnLoadSample").click()')
        },
        {
          label: 'Reset Files',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnResetFiles").click()')
        },
        { type: 'separator' },
        {
          label: 'Generate Dashboard',
          accelerator: 'CmdOrCtrl+G',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnGenerateDashboard").click()')
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: 'Alt+F4',
          click: () => app.quit()
        }
      ]
    },
    {
      label: 'Export',
      submenu: [
        {
          label: 'Export 1080p PNG',
          accelerator: 'CmdOrCtrl+Shift+1',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnExport1080p") && document.getElementById("btnExport1080p").click()')
        },
        {
          label: 'Export 4K PNG',
          accelerator: 'CmdOrCtrl+Shift+4',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnExport4K") && document.getElementById("btnExport4K").click()')
        },
        {
          label: 'Export PDF',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnExportPDF") && document.getElementById("btnExportPDF").click()')
        },
        {
          label: 'Print Dashboard',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow.webContents.executeJavaScript('document.getElementById("btnPrint") && document.getElementById("btnPrint").click()')
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Zoom In',
          accelerator: 'CmdOrCtrl+=',
          click: () => mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() + 0.5)
        },
        {
          label: 'Zoom Out',
          accelerator: 'CmdOrCtrl+-',
          click: () => mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() - 0.5)
        },
        {
          label: 'Reset Zoom',
          accelerator: 'CmdOrCtrl+0',
          click: () => mainWindow.webContents.setZoomLevel(0)
        },
        { type: 'separator' },
        {
          label: 'Toggle Full Screen',
          accelerator: 'F11',
          click: () => mainWindow.setFullScreen(!mainWindow.isFullScreen())
        },
        { type: 'separator' },
        {
          label: 'Toggle Developer Tools',
          accelerator: 'F12',
          click: () => mainWindow.webContents.toggleDevTools()
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => mainWindow.reload()
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Samagra Dashboard',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Samagra Dashboard Generator',
              icon: path.join(__dirname, 'assets', 'icon.png'),
              message: 'Samagra Dashboard Generator',
              detail: [
                'Version 1.0.0',
                '',
                'Executive Dashboard Generator for Local Body Onboarding Progress.',
                'Government Executive Toolkit · Madhya Pradesh',
                '',
                'Supports Gram Panchayat, Ward & Local Body Excel datasets.',
                'Generates 4-section executive dashboards with export to PNG/PDF.'
              ].join('\n'),
              buttons: ['OK']
            });
          }
        },
        {
          label: 'View on GitHub',
          click: () => shell.openExternal('https://github.com')
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// ──────────────────────────────────────────────
//  IPC HANDLERS (for preload bridge)
// ──────────────────────────────────────────────
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('app:name', () => app.getName());

ipcMain.handle('dialog:save', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result;
});

ipcMain.handle('dialog:open', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, options);
  return result;
});

ipcMain.handle('fs:writeFile', async (event, filePath, data) => {
  try {
    const buffer = Buffer.from(data);
    fs.writeFileSync(filePath, buffer);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ──────────────────────────────────────────────
//  APP LIFECYCLE
// ──────────────────────────────────────────────
app.whenReady().then(() => {
  createSplashScreen();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Security: Prevent new window creation from renderer
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (navigationEvent, navigationUrl) => {
    navigationEvent.preventDefault();
    shell.openExternal(navigationUrl);
  });
});
