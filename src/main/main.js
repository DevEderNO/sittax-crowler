/**
 * @fileoverview Entry point do Sittax Automações
 * Orquestra inicialização do app Electron, servidor e conexão do browser
 */

const { app, BrowserWindow } = require("electron");
const config = require("./config");
const {
  createWindow,
  createWorkerWindow,
  registerIpcHandlers,
} = require("./window");
const { createTray } = require("./tray");
const {
  handleDeepLink,
  registerProtocol,
  findDeepLinkInArgs,
  setupDeepLinkListeners,
} = require("./deeplink");
const { connectToBrowser } = require("./services/browser");
const { startServer } = require("./server");
const { spawnWorker, stopWorker } = require("./services/worker-manager");

// Configuração de debug remoto para conexão do Playwright
app.commandLine.appendSwitch(
  "remote-debugging-port",
  config.cdpPort.toString(),
);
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
 * Inicializa a aplicação
 */
async function initialize() {
  try {
    await createWindow();
    await createWorkerWindow(); // Janela separada para automações
    await connectToBrowser(config.cdpUrl);
    spawnWorker(); // Inicia worker de automação
    await startServer(config.serverPort);
  } catch (error) {
    console.error("Erro na inicialização:", error);
    process.exit(1);
  }
}

// Event handlers do Electron
app.whenReady().then(() => {
  registerProtocol();
  registerIpcHandlers();
  createTray();
  initialize();

  // Caso o app seja aberto já via deep link
  const deepLink = findDeepLinkInArgs(process.argv);
  if (deepLink) {
    // Aguarda o renderer ficar pronto
    setTimeout(() => handleDeepLink(deepLink), 1000);
  }
});

// Configura listeners de deep link
setupDeepLinkListeners(handleDeepLink);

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

/**
 * ================================
 * BEFORE QUIT
 * ================================
 */
app.on("before-quit", () => {
  stopWorker();
});
