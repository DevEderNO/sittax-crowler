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

  // ================================
  // Worker Events - Feedback em tempo real
  // ================================

  /**
   * Registra callback para quando o worker iniciar
   */
  onWorkerStart: (callback) => {
    ipcRenderer.on("worker:start", (_, data) => callback(data));
  },

  /**
   * Registra callback para progresso do worker
   */
  onWorkerProgress: (callback) => {
    ipcRenderer.on("worker:progress", (_, data) => callback(data));
  },

  /**
   * Registra callback para logs do worker
   */
  onWorkerLog: (callback) => {
    ipcRenderer.on("worker:log", (_, data) => callback(data));
  },

  /**
   * Registra callback para erros do worker
   */
  onWorkerError: (callback) => {
    ipcRenderer.on("worker:error", (_, data) => callback(data));
  },

  /**
   * Registra callback para resultado do worker
   */
  onWorkerResult: (callback) => {
    ipcRenderer.on("worker:result", (_, data) => callback(data));
  },

  /**
   * Remove todos os listeners de um canal
   */
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
