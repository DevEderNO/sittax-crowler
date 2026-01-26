/**
 * @fileoverview Gerenciador de Workers para automações
 * Controla ciclo de vida do UtilityProcess e envia feedback para UI
 */

const { utilityProcess } = require("electron");
const config = require("../config");
const { sendToRenderer } = require("../window");

/** Referência ao worker atual */
let worker = null;

/** Callbacks registrados para resolver promises de automação */
const pendingRequests = new Map();

/** ID incremental para requests */
let requestIdCounter = 0;

/**
 * Tipos de mensagens
 * @enum {string}
 */
const MessageType = {
  RUN_AUTOMATION: "RUN_AUTOMATION",
  STOP: "STOP",
  PROGRESS: "PROGRESS",
  LOG: "LOG",
  ERROR: "ERROR",
  RESULT: "RESULT",
  READY: "READY",
};

/**
 * Handler de mensagens do worker
 * Encaminha feedback para o renderer via IPC
 */
function handleWorkerMessage(message) {
  const { type, step, message: msg, level, data, errors, timestamp } = message;

  switch (type) {
    case MessageType.READY:
      console.log("[Worker] ✅ Worker pronto");
      sendToRenderer("worker:ready", { timestamp });
      break;

    case MessageType.PROGRESS:
      console.log(`[Worker] 📊 Passo ${step}: ${msg}`);
      sendToRenderer("worker:progress", { step, message: msg, timestamp });
      break;

    case MessageType.LOG:
      const icon = level === "error" ? "❌" : level === "warn" ? "⚠️" : "ℹ️";
      console.log(`[Worker] ${icon} ${msg}`);
      sendToRenderer("worker:log", { level, message: msg, timestamp });
      break;

    case MessageType.ERROR:
      console.error(`[Worker] ❌ Erro: ${msg}`);
      sendToRenderer("worker:error", { message: msg, errors, timestamp });
      break;

    case MessageType.RESULT:
      console.log("[Worker] 📦 Resultado:", data?.sucesso ? "✅" : "❌");
      sendToRenderer("worker:result", { data, timestamp });

      // Resolve a promise pendente
      if (pendingRequests.size > 0) {
        const [requestId, resolver] = pendingRequests.entries().next().value;
        pendingRequests.delete(requestId);
        resolver(data);
      }
      break;

    default:
      console.log(`[Worker] Mensagem: ${type}`);
  }
}

/**
 * Inicia o worker de automação
 * @returns {import('electron').UtilityProcess}
 */
function spawnWorker() {
  if (worker) {
    console.log("[WorkerManager] Worker já rodando");
    return worker;
  }

  const workerPath = config.paths.worker;
  console.log(`[WorkerManager] Iniciando worker: ${workerPath}`);

  worker = utilityProcess.fork(workerPath, [], {
    serviceName: "Sittax Automações Worker",
    stdio: "pipe",
  });

  worker.on("message", handleWorkerMessage);

  worker.stdout?.on("data", (data) => {
    console.log(`[Worker stdout] ${data.toString().trim()}`);
  });

  worker.stderr?.on("data", (data) => {
    console.error(`[Worker stderr] ${data.toString().trim()}`);
  });

  worker.on("exit", (code) => {
    console.log(`[WorkerManager] Worker encerrado (código: ${code})`);
    worker = null;

    for (const [, resolver] of pendingRequests) {
      resolver({
        sucesso: false,
        errors: ["Worker encerrado inesperadamente"],
      });
    }
    pendingRequests.clear();
  });

  console.log("[WorkerManager] ✅ Worker spawned");
  return worker;
}

/**
 * Para o worker de automação
 */
function stopWorker() {
  if (!worker) return;

  worker.postMessage({ type: MessageType.STOP });
  worker.kill();
  worker = null;
  console.log("[WorkerManager] Worker encerrado");
}

/**
 * Retorna o worker atual
 * @returns {import('electron').UtilityProcess|null}
 */
function getWorker() {
  return worker;
}

/**
 * Verifica se o worker está ativo
 * @returns {boolean}
 */
function isWorkerRunning() {
  return worker !== null;
}

/**
 * Executa uma automação no worker
 * @param {string} automationType - Tipo da automação
 * @param {object} payload - Dados da automação
 * @returns {Promise<object>} Resultado
 */
function runAutomation(automationType, payload) {
  return new Promise((resolve, reject) => {
    if (!worker) {
      try {
        spawnWorker();
      } catch (error) {
        reject(new Error("Falha ao iniciar worker"));
        return;
      }
    }

    const requestId = ++requestIdCounter;
    pendingRequests.set(requestId, resolve);

    // Notifica UI que automação iniciou
    sendToRenderer("worker:start", { automationType, timestamp: Date.now() });

    worker.postMessage({
      type: MessageType.RUN_AUTOMATION,
      requestId,
      payload: {
        automationType,
        ...payload,
      },
    });

    console.log(
      `[WorkerManager] Automação ${automationType} enviada (#${requestId})`,
    );
  });
}

module.exports = {
  spawnWorker,
  stopWorker,
  getWorker,
  isWorkerRunning,
  runAutomation,
  MessageType,
};
