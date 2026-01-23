/**
 * @fileoverview Gerenciamento do System Tray
 */

const { Tray, Menu, nativeImage } = require("electron");
const config = require("./config");
const { getMainWindow, createWindow } = require("./window");

/** Referência ao tray */
let tray = null;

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
      click: () => {
        const mainWindow = getMainWindow();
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
        const { app } = require("electron");
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    const mainWindow = getMainWindow();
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
