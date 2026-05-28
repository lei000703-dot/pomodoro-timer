const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;
let stickyWindow = null;
let tray = null;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 380,
    height: 560,
    resizable: false,
    frame: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile('index.html');

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

let stickyWidth = 300;
let stickyHeight = 560;
let moveTimer = null;

function positionStickyWindow() {
  if (!stickyWindow || stickyWindow.isDestroyed()) return;
  const mainBounds = mainWindow.getBounds();
  stickyWindow.setBounds({
    x: mainBounds.x + mainBounds.width + 8,
    y: mainBounds.y,
    width: stickyWidth,
    height: stickyHeight
  });
}

function createStickyWindow() {
  const mainBounds = mainWindow.getBounds();
  stickyHeight = mainBounds.height;

  stickyWindow = new BrowserWindow({
    width: stickyWidth,
    height: stickyHeight,
    x: mainBounds.x + mainBounds.width + 8,
    y: mainBounds.y,
    resizable: true,
    frame: true,
    icon: path.join(__dirname, 'icon.png'),
    title: '今日任务',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  stickyWindow.setMenuBarVisibility(false);
  stickyWindow.loadFile('sticky.html');

  stickyWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      stickyWindow.hide();
    }
  });

  stickyWindow.on('closed', () => {
    stickyWindow = null;
  });

  // follow main window with throttle
  mainWindow.on('move', () => {
    clearTimeout(moveTimer);
    moveTimer = setTimeout(positionStickyWindow, 50);
  });
}

function toggleStickyWindow() {
  if (!stickyWindow || stickyWindow.isDestroyed()) {
    createStickyWindow();
    return;
  }
  if (stickyWindow.isVisible()) {
    stickyWindow.hide();
  } else {
    stickyWindow.show();
    stickyWindow.focus();
  }
}

function createTray() {
  const trayIcon = nativeImage.createFromPath(path.join(__dirname, 'icon-tray.png'));
  tray = new Tray(trayIcon);
  tray.setToolTip('番茄钟');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      }
    },
    {
      label: '今日任务',
      click: () => {
        toggleStickyWindow();
      }
    },
    {
      label: '始终置顶',
      type: 'checkbox',
      checked: false,
      click: (item) => {
        mainWindow.setAlwaysOnTop(item.checked);
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// IPC
ipcMain.on('toggle-sticky', () => {
  toggleStickyWindow();
});

app.whenReady().then(() => {
  createWindow();
  createStickyWindow();
  createTray();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
