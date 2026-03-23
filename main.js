const { app, BrowserWindow, ipcRenderer, nativeImage, clipboard, shell, ipcMain, desktopCapturer, screen, Tray, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { dialog } = require('electron');


app.whenReady().then(() => {
    const window = new BrowserWindow({
        width: 80,
        height: 80,
        webPreferences: {
            contextIsolation: false,
            nodeIntegration: true,
        },
        frame: false,
        transparent: true,
        resizable: false,
        alwaysOnTop: true,
    });

    const iconPath = path.join(__dirname, "assets/icon.png");
    const tray = new Tray(iconPath);
    tray.on('click', () => {
        window.isVisible() ? window.hide() : window.show();
    });

    const menuTemplate = [
        {
            label: "Quit",
            click: () => {
                app.quit();
            }
        },
        {
            label: "Capture Screen",
            click: async () => {
                captureScreen();
            }
        },
        {
            label: "Open Screenshots Folder",
            click: () => {
                const screenshotsPath = path.join(os.homedir(), 'Desktop', 'screen-capturer');
                if(!fs.existsSync(screenshotsPath)){
                    fs.mkdirSync(screenshotsPath);
                }
                shell.openExternal(`file://${screenshotsPath}`);
            }
        }
    ];

    const contextMenu = Menu.buildFromTemplate(menuTemplate);
    tray.setContextMenu(contextMenu);

    // window.loadFile('code.html');
    window.loadFile('index.html');
    window.show();


    ipcMain.on('capture-screen', async () => {
        // Handle screen capture logic here
        captureScreen();
    });

    const captureScreen = async () => {
        window.hide();
        const screenSize = screen.getPrimaryDisplay();

        const primaryDisplay = screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.size;
        const scaleFactor = primaryDisplay.scaleFactor;

        const screens = await desktopCapturer.getSources({
            types: ['screen'],
            thumbnailSize: {
                width: width * scaleFactor,
                height: height * scaleFactor,
            },
        });

        const img = screens[0].thumbnail.toPNG();

        const image = nativeImage.createFromBuffer(screens[0].thumbnail.toPNG());

        clipboard.writeImage(image);

        const choice = await dialog.showMessageBox(window, {
            type: 'question',
            buttons: ['Save to Folder', 'Clipboard Only'],
            defaultId: 0,
            title: 'Screenshot Captured',
            message: 'What would you like to do with the screenshot?',
        });

        if (choice.response === 0) {
            // Save to folder
            const timeStamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `screenshot-${timeStamp}.png`;
            const screenshotsDir = path.join(os.homedir(), 'Desktop', 'screen-capturer');
            if (!fs.existsSync(screenshotsDir)) {
                try {
                    fs.mkdirSync(screenshotsDir);
                } catch (err) {
                    console.error('Failed to create screenshots directory:', err);
                    return;
                }
            }
            const filePath = path.join(screenshotsDir, filename);
            fs.writeFile(filePath, img, (err) => {
            if (err) {
                console.error('Failed to write screenshot:', err);
                return;
            }
            window.show();
            });
        } else {
            // Clipboard only
            window.show();
        }
    };
    // open console for debugging
    // window.webContents.openDevTools();
});