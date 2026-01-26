/**
 * @fileoverview Configurações centralizadas do Sittax Automações
 */

const path = require("path");
const { app } = require("electron");

/**
 * Configurações da aplicação
 */
const config = {
  /** Nome da aplicação */
  appName: "Sittax Automações",

  /** Protocolo para deep links */
  protocol: "sittaxautomacoes",

  /** Porta do servidor Express */
  serverPort: 3000,

  /** Porta para debug remoto (CDP) */
  cdpPort: 9222,

  /** URL do endpoint CDP */
  get cdpUrl() {
    return `http://localhost:${this.cdpPort}`;
  },

  /** Dimensões da janela principal */
  window: {
    width: 1200,
    height: 800,
  },

  /** Caminhos importantes */
  paths: {
    /** Caminho do ícone da aplicação */
    get icon() {
      if (process.platform === "win32") {
        if (app.isPackaged) {
          return path.join(app.getAppPath(), "assets", "icon.ico");
        }
        return path.join(__dirname, "..", "..", "assets", "icon.ico");
      } else {
        if (app.isPackaged) {
          return path.join(app.getAppPath(), "assets", "icon.png");
        }
        return path.join(__dirname, "..", "..", "assets", "icon.png");
      }
    },
    /** Caminho do preload */
    get preload() {
      return path.join(__dirname, "preload.js");
    },
    /** Caminho do index.html do renderer */
    get rendererIndex() {
      return path.join(__dirname, "..", "renderer", "index.html");
    },
    /** Caminho do worker de automação */
    get worker() {
      return path.join(__dirname, "workers", "worker.js");
    },
  },
};

module.exports = config;
