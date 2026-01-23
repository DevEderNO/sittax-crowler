const { app, BrowserWindow, Tray, Menu, nativeImage } = require("electron");
const path = require("path");
const { connectToBrowser } = require("./services/browser");
const { startServer } = require("./server");

let mainWindow = null;
let tray = null;

// Configuração de debug remoto para conexão do Playwright
app.commandLine.appendSwitch("remote-debugging-port", "9222");
app.commandLine.appendSwitch("remote-allow-origins", "*");

/**
 * ================================
 * SINGLE INSTANCE
 * ================================
 */
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

/**
 * ================================
 * CREATE TRAY
 * ================================
 */
function createTray() {
  const iconPath = path.join(__dirname, "assets", "sittax.png");
  const icon = nativeImage.createFromPath(iconPath);

  tray = new Tray(icon);
  tray.setToolTip("Sittax Crowler");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Abrir",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      },
    },
    { type: "separator" },
    {
      label: "Sair",
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        if (mainWindow.isFocused()) {
          mainWindow.hide();
        } else {
          mainWindow.focus();
        }
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
}

/**
 * ================================
 * CREATE WINDOW
 * ================================
 */
async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: true,
    icon: path.join(__dirname, "assets", "sittax.png"),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
    },
  });
  // DEV
  // if (!app.isPackaged) {
  mainWindow.loadFile("index.html");
  // } else {
  // mainWindow.loadFile(path.join(__dirname, "index.html"));
  // }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

/**
 * Inicializa a aplicação
 */
async function initialize() {
  try {
    await createWindow();
    await connectToBrowser("http://localhost:9222");
    await startServer(3000);
  } catch (error) {
    console.error("Erro na inicialização:", error);
    process.exit(1);
  }
}

/**
 * ================================
 * DEEP LINK HANDLER
 * ================================
 */
function handleDeepLink(url) {
  console.log("🔗 Deep link recebido:", url);

  if (!url.startsWith("sittaxcrowler://")) return;

  if (mainWindow) {
    mainWindow.webContents.send("deep-link", url);
    mainWindow.focus();
  }
}

// Event handlers do Electron
app.whenReady().then(() => {
  if (!app.isDefaultProtocolClient("sittaxcrowler")) {
    app.setAsDefaultProtocolClient("sittaxcrowler");
  }

  createTray();
  initialize();

  // Caso o app seja aberto já via deep link
  if (process.argv.length > 1) {
    const deepLink = process.argv.find((arg) =>
      arg.startsWith("sittaxcrowler://"),
    );
    if (deepLink) {
      // Aguarda o renderer ficar pronto
      setTimeout(() => handleDeepLink(deepLink), 1000);
    }
  }
});

/**
 * ================================
 * SECOND INSTANCE (Windows / Linux)
 * ================================
 */
app.on("second-instance", (_, argv) => {
  const deepLink = argv.find((arg) => arg.startsWith("sittaxcrowler://"));

  if (deepLink) {
    handleDeepLink(deepLink);
  }

  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

/**
 * ================================
 * macOS OPEN URL
 * ================================
 */
app.on("open-url", (event, url) => {
  event.preventDefault();
  handleDeepLink(url);
});

/**
 * ================================
 * ACTIVATE (macOS)
 * ================================
 */
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

/**
 * ================================
 * QUIT
 * ================================
 */
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
