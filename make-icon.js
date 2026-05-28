// Run: npm run make-icon
// Generates icon.png and icon-tray.png
const { app, BrowserWindow, nativeImage, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 128,
    height: 128,
    frame: false,
    transparent: true,
    show: false,
    webPreferences: { nodeIntegration: true, contextIsolation: false }
  });

  const iconHtml = path.join(__dirname, 'icon-gen.html');
  await win.loadFile(iconHtml);

  // wait for render signal
  await new Promise((resolve) => {
    ipcMain.once('icon-ready', resolve);
  });

  // wait for paint
  await new Promise(r => setTimeout(r, 300));

  let image = await win.webContents.capturePage();
  // handle high-DPI: resize down if needed
  const size = image.getSize();
  if (size.width !== 128 || size.height !== 128) {
    image = image.resize({ width: 128, height: 128 });
  }
  const png = image.toPNG();
  fs.writeFileSync(path.join(__dirname, 'icon.png'), png);

  const trayImg = image.resize({ width: 16, height: 16 });
  fs.writeFileSync(path.join(__dirname, 'icon-tray.png'), trayImg.toPNG());

  console.log('Icon generated: icon.png (' + png.length + ' bytes) + icon-tray.png');
  win.close();
  app.quit();
});
