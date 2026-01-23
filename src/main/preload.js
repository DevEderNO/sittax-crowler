const { contextBridge, ipcRenderer } = require("electron");

/**
 * API segura exposta ao Renderer via contextBridge
 * Apenas funções específicas são expostas, nunca o Node.js inteiro
 */
contextBridge.exposeInMainWorld("electronAPI", {
  /**
   * Registra callback para receber deep links
   * @param {function} callback - Função chamada quando deep link é recebido
   */
  onDeepLink: (callback) => {
    ipcRenderer.on("deep-link", (_, url) => callback(url));
  },

  /**
   * Copia texto para a área de transferência
   * @param {string} text - Texto a ser copiado
   * @returns {Promise<void>}
   */
  copyToClipboard: (text) => ipcRenderer.invoke("clipboard:write", text),

  /**
   * Exibe uma notificação do sistema
   * @param {string} title - Título da notificação
   * @param {string} body - Corpo da notificação
   * @returns {Promise<void>}
   */
  showNotification: (title, body) =>
    ipcRenderer.invoke("notification:show", { title, body }),
});
