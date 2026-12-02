const { contextBridge } = require("electron")
contextBridge.exposeInMainWorld("royscReceipt", { desktop: true })
