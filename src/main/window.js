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
  setAllowQuit,
  createWindow,
  registerIpcHandlers,
};
