/**
 * @fileoverview Gerenciamento de janelas do Electron
 */

const { BrowserWindow, ipcMain, clipboard, Notification } = require("electron");
const config = require("./config");

/** Referência à janela principal */
let mainWindow = null;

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
  createWindow,
  registerIpcHandlers,
};
