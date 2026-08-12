const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("path");
const { createAndStartCompression } = require("./tools");

let compression = null;

function createWindow() {
    const window = new BrowserWindow({
        width: 600,
        height: 450,
        webPreferences: {
            preload: path.join(__dirname, "preload.js")
        }
    });

    window.loadFile("helper-htmls/compressor.html");
}

// Select a folder and start compression.
ipcMain.handle("start-compression", function () {
    const selected = dialog.showOpenDialogSync({
        properties: ["openDirectory"]
    });

    if (!selected) {
        return null;
    }

    compression = createAndStartCompression(selected[0]);
    return selected[0];
});

// Send the current progress to the renderer.
ipcMain.handle("get-compression-progress", function () {
    if (!compression) {
        return null;
    }

    return compression.getProgress();
});

app.whenReady().then(createWindow);

app.on("window-all-closed", function () {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
