/**
 * @fileoverview Gerenciamento do System Tray
 */

const { Tray, Menu, nativeImage, app, Notification } = require("electron");
const config = require("./config");
const { getMainWindow, createWindow, setAllowQuit } = require("./window");

/** Referência ao tray */
let tray = null;

/**
 * Mostra a janela principal
 */
function showWindow() {
  const mainWindow = getMainWindow();
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  } else {
    createWindow();
  }
}

/**
 * Fecha a aplicação de verdade
 */
function quitApp() {
  setAllowQuit(true);
  app.quit();
}

/**
 * Cria o system tray com menu de contexto
 */
function createTray() {
  const icon = nativeImage.createFromPath(config.paths.icon);
  tray = new Tray(icon);
  tray.setToolTip(config.appName);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Abrir",
      click: showWindow,
    },
    { type: "separator" },
    {
      label: "Sair",
      click: quitApp,
    },
  ]);

  tray.setContextMenu(contextMenu);

  // Clique simples no ícone abre a janela
  tray.on("click", showWindow);

  // Duplo clique também abre
  tray.on("double-click", showWindow);
}

/**
 * Retorna a referência do tray
 * @returns {Tray|null}
 */
function getTray() {
  return tray;
}

module.exports = {
  createTray,
  getTray,
};
