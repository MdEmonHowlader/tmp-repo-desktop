const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("invoke", function (signal) {
    return ipcRenderer.invoke(signal);
});
