/**
 * @fileoverview Handlers de Deep Link (protocolo customizado)
 */

const { app } = require("electron");
const config = require("./config");
const { getMainWindow } = require("./window");

/**
 * Processa uma URL de deep link
 * @param {string} url - URL do deep link (ex: sittaxautomacoes://...)
 */
function handleDeepLink(url) {
  console.log("🔗 Deep link recebido:", url);

  if (!url.startsWith(`${config.protocol}://`)) return;

  const mainWindow = getMainWindow();
  if (mainWindow) {
    mainWindow.webContents.send("deep-link", url);
    mainWindow.focus();
  }
}

/**
 * Registra o app como handler do protocolo customizado
 */
function registerProtocol() {
  if (!app.isDefaultProtocolClient(config.protocol)) {
    app.setAsDefaultProtocolClient(config.protocol);
  }
}

/**
 * Verifica se há deep link nos argumentos de inicialização
 * @param {string[]} argv - Argumentos da linha de comando
 * @returns {string|undefined} URL do deep link se encontrada
 */
function findDeepLinkInArgs(argv) {
  return argv.find((arg) => arg.startsWith(`${config.protocol}://`));
}

/**
 * Configura listeners de deep link no app
 * @param {function} onDeepLink - Callback para processar deep links
 */
function setupDeepLinkListeners(onDeepLink) {
  // Segunda instância (Windows/Linux)
  app.on("second-instance", (_, argv) => {
    const deepLink = findDeepLinkInArgs(argv);
    if (deepLink) {
      onDeepLink(deepLink);
    }

    const mainWindow = getMainWindow();
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // macOS
  app.on("open-url", (event, url) => {
    event.preventDefault();
    onDeepLink(url);
  });
}

module.exports = {
  handleDeepLink,
  registerProtocol,
  findDeepLinkInArgs,
  setupDeepLinkListeners,
};
