/**
 * @fileoverview Gerenciamento de janelas do Electron
 */

const {
  BrowserWindow,
  ipcMain,
  clipboard,
  Notification,
  app,
} = require("electron");
const config = require("./config");

/** Referência à janela principal */
let mainWindow = null;

/** Referência à janela do worker (automação) */
let workerWindow = null;

/** Flag para permitir fechamento real do app */
let allowQuit = false;

/**
 * Retorna a janela principal
 * @returns {BrowserWindow|null}
 */
function getMainWindow() {
  return mainWindow;
}

/**
 * Define a janela principal
 * @param {BrowserWindow|null} win
 */
function setMainWindow(win) {
  mainWindow = win;
}

/**
 * Retorna a janela do worker
 * @returns {BrowserWindow|null}
 */
function getWorkerWindow() {
  return workerWindow;
}

/**
 * Permite o fechamento real da aplicação
 * Chamado pelo tray ao clicar em "Sair"
 */
function setAllowQuit(value) {
  allowQuit = value;
}

/**
 * Cria a janela principal da aplicação
 * @returns {Promise<BrowserWindow>}
 */
async function createWindow() {
  mainWindow = new BrowserWindow({
    width: config.window.width,
    height: config.window.height,
    show: true,
    icon: config.paths.icon,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: config.paths.preload,
    },
  });

  mainWindow.loadFile(config.paths.rendererIndex);

  // Intercepta o evento de fechar - minimiza para tray ao invés de fechar
  mainWindow.on("close", (event) => {
    if (!allowQuit) {
      event.preventDefault();
      mainWindow.hide();

      // Notifica o usuário na primeira vez (opcional, pode remover)
      if (!mainWindow._notifiedMinimize) {
        new Notification({
          title: config.appName,
          body: "A aplicação continua rodando na bandeja do sistema.",
        }).show();
        mainWindow._notifiedMinimize = true;
      }
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

/**
 * Cria a janela do worker para automações
 * Janela separada que executa as automações sem bloquear a UI
 * @returns {Promise<BrowserWindow>}
 */
async function createWorkerWindow() {
  if (workerWindow && !workerWindow.isDestroyed()) {
    return workerWindow;
  }

  workerWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false, // Janela oculta por padrão
    icon: config.paths.icon,
    title: "Sittax Worker",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false, // Necessário para automação
    },
  });

  // Carrega uma página em branco inicialmente
  await workerWindow.loadURL("about:blank");

  workerWindow.on("closed", () => {
    workerWindow = null;
  });

  console.log("[Window] ✅ Worker window criada");
  return workerWindow;
}

/**
 * Fecha a janela do worker
 */
function closeWorkerWindow() {
  if (workerWindow && !workerWindow.isDestroyed()) {
    workerWindow.close();
    workerWindow = null;
    console.log("[Window] Worker window fechada");
  }
}

/**
 * Envia evento para o renderer da mainWindow
 * @param {string} channel - Canal IPC
 * @param {any} data - Dados a enviar
 */
function sendToRenderer(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data);
  }
}

/**
 * Registra handlers IPC para comunicação segura com o renderer
 */
function registerIpcHandlers() {
  // Handler para copiar texto para clipboard
  ipcMain.handle("clipboard:write", (_, text) => {
    clipboard.writeText(text);
  });

  // Handler para exibir notificação
  ipcMain.handle("notification:show", (_, { title, body }) => {
    new Notification({ title, body }).show();
  });
}

module.exports = {
  getMainWindow,
  setMainWindow,
  getWorkerWindow,
  setAllowQuit,
  createWindow,
  createWorkerWindow,
  closeWorkerWindow,
  sendToRenderer,
  registerIpcHandlers,
};
