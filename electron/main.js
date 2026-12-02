const { app, BrowserWindow, dialog, shell } = require("electron")
const path = require("path")
const fs = require("fs")
const { spawn } = require("child_process")
const net = require("net")
const http = require("http")

let autoUpdater = null
try {
  autoUpdater = require("electron-updater").autoUpdater
} catch {
  autoUpdater = null
}

let mainWindow
let serverProcess
let appPort = 3095

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

function getAppDataDir() {
  const dir = path.join(app.getPath("userData"), "data")
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

function ensureEnv() {
  const dataDir = getAppDataDir()
  const dbFile = path.join(dataDir, "roysc-receipt.db")
  if (!fs.existsSync(dbFile) || fs.statSync(dbFile).size === 0) {
    const templateCandidates = [
      path.join(process.resourcesPath, "app", "prisma", "template.db"),
      path.join(__dirname, "..", "prisma", "template.db"),
    ]
    const templateDb = templateCandidates.find((p) => fs.existsSync(p))
    if (templateDb) {
      fs.copyFileSync(templateDb, dbFile)
    }
  }
  const dbPath = dbFile.replace(/\\/g, "/")
  process.env.DATABASE_URL = process.env.DATABASE_URL || `file:${dbPath}`
  process.env.ROYSC_DATA_DIR = app.getPath("userData")
  process.env.WEB_MODE = "false"

  const candidates = [
    path.join(process.resourcesPath, "app", ".next", "standalone", ".env"),
    path.join(__dirname, "..", ".env"),
  ]
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
        const m = line.match(/^([A-Z0-9_]+)=(?:"([^"]*)"|(.*))$/)
        if (m && m[1] !== "DATABASE_URL" && !process.env[m[1]]) {
          process.env[m[1]] = (m[2] ?? m[3] ?? "").trim()
        }
      }
      break
    }
  }
  if (!process.env.SYNC_REMOTE_URL) {
    process.env.SYNC_REMOTE_URL = "https://roysc-receipt.vercel.app"
  }
}

function findFreePort(start = 3095) {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.listen(start, "127.0.0.1", () => {
      const p = srv.address().port
      srv.close(() => resolve(p))
    })
    srv.on("error", () => resolve(findFreePort(start + 1)))
  })
}

function waitForServer(port, timeout = 25000) {
  const start = Date.now()
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(`http://127.0.0.1:${port}/login`, (res) => {
        res.resume()
        resolve()
      })
      req.on("error", () => {
        if (Date.now() - start > timeout) reject(new Error("Server timeout"))
        else setTimeout(check, 250)
      })
    }
    check()
  })
}

async function runPrismaInit() {
  const root = app.isPackaged ? path.join(process.resourcesPath, "app") : path.join(__dirname, "..")
  const prismaBin = path.join(root, "node_modules", "prisma", "build", "index.js")
  const schema = path.join(root, "prisma", "schema.prisma")
  if (!fs.existsSync(prismaBin) || !fs.existsSync(schema)) return

  await new Promise((resolve) => {
    const child = spawn(process.execPath, [prismaBin, "db", "push", "--schema", schema, "--skip-generate"], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      windowsHide: true,
    })
    child.on("close", resolve)
    child.on("error", resolve)
  })

  const seedJs = path.join(root, "prisma", "seed.js")
  if (fs.existsSync(seedJs)) {
    await new Promise((resolve) => {
      const child = spawn(process.execPath, [seedJs], {
        cwd: root,
        env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
        windowsHide: true,
      })
      child.on("close", resolve)
      child.on("error", resolve)
    })
  }
}

async function startServer() {
  appPort = await findFreePort(3095)
  const standaloneDir = app.isPackaged
    ? path.join(process.resourcesPath, "app", ".next", "standalone")
    : path.join(__dirname, "..", ".next", "standalone")

  const serverJs = path.join(standaloneDir, "server.js")
  if (!fs.existsSync(serverJs)) {
    throw new Error(`No se encontró server.js en ${serverJs}`)
  }

  let serverLogs = ""
  serverProcess = spawn(process.execPath, [serverJs], {
    cwd: standaloneDir,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: String(appPort), HOSTNAME: "127.0.0.1" },
    stdio: "pipe",
    windowsHide: true,
  })
  serverProcess.stderr?.on("data", (chunk) => {
    serverLogs = (serverLogs + chunk.toString()).slice(-3000)
  })
  serverProcess.stdout?.on("data", (chunk) => {
    serverLogs = (serverLogs + chunk.toString()).slice(-3000)
  })
  serverProcess.once("exit", (code) => {
    if (code !== null && code !== 0) {
      serverLogs = `${serverLogs}\n[exit code ${code}]`
    }
  })

  try {
    await waitForServer(appPort)
  } catch (err) {
    throw new Error(`${err.message}\n\n${serverLogs}`.trim())
  }
}

function setupAutoUpdater() {
  if (!app.isPackaged || !autoUpdater) return
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on("update-downloaded", async (info) => {
    const res = await dialog.showMessageBox(mainWindow || undefined, {
      type: "info",
      title: "Actualización disponible",
      message: `Roysc Receipt v${info.version} está lista para instalar.`,
      buttons: ["Reiniciar e instalar", "Más tarde"],
      defaultId: 0,
    })
    if (res.response === 0) autoUpdater.quitAndInstall(false, true)
  })
  setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 6000)
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000)
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: "Roysc Receipt",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  })

  mainWindow.once("ready-to-show", () => mainWindow.show())
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url)
    return { action: "deny" }
  })

  await mainWindow.loadURL(`http://127.0.0.1:${appPort}`)
}

app.whenReady().then(async () => {
  try {
    ensureEnv()
    await runPrismaInit()
    await startServer()
    await createWindow()
    setupAutoUpdater()
  } catch (err) {
    console.error("[Roysc Receipt startup error]", err)
    dialog.showErrorBox(
      "Error al iniciar Roysc Receipt",
      err instanceof Error ? err.stack || err.message : String(err)
    )
    app.quit()
  }
})

app.on("window-all-closed", () => {
  if (serverProcess) try { serverProcess.kill() } catch {}
  if (process.platform !== "darwin") app.quit()
})
