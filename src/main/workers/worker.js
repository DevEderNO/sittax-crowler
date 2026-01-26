/**
 * @fileoverview Worker para execução de automações
 * Roda em UtilityProcess, conecta via CDP à janela worker separada
 */

const { chromium } = require("playwright-core");

/** Constantes de configuração */
const CDP_URL = "http://localhost:9222";

/** Referência à página do worker (mantida após identificação) */
let workerPageRef = null;

/** Instância do browser conectada via CDP */
let browser = null;

/**
 * Tipos de mensagens suportadas
 * @enum {string}
 */
const MessageType = {
  // Main → Worker
  RUN_AUTOMATION: "RUN_AUTOMATION",
  STOP: "STOP",

  // Worker → Main
  PROGRESS: "PROGRESS",
  LOG: "LOG",
  ERROR: "ERROR",
  RESULT: "RESULT",
  READY: "READY",
};

/**
 * Envia mensagem de progresso para o main process
 * @param {number} step - Número do passo atual
 * @param {string} message - Descrição do passo
 */
function sendProgress(step, message) {
  process.parentPort.postMessage({
    type: MessageType.PROGRESS,
    step,
    message,
    timestamp: Date.now(),
  });
}

/**
 * Envia log para o main process
 * @param {string} level - Nível do log (info, warn, error)
 * @param {string} message - Mensagem
 */
function sendLog(level, message) {
  process.parentPort.postMessage({
    type: MessageType.LOG,
    level,
    message,
    timestamp: Date.now(),
  });
}

/**
 * Envia erro para o main process
 * @param {string} message - Mensagem de erro
 * @param {string[]} [errors] - Lista de erros
 */
function sendError(message, errors = null) {
  process.parentPort.postMessage({
    type: MessageType.ERROR,
    message,
    errors,
    timestamp: Date.now(),
  });
}

/**
 * Envia resultado para o main process
 * @param {object} data - Dados do resultado
 */
function sendResult(data) {
  process.parentPort.postMessage({
    type: MessageType.RESULT,
    data,
    timestamp: Date.now(),
  });
}

/**
 * Conecta ao browser Electron via CDP
 * @returns {Promise<import('playwright-core').Browser>}
 */
async function connectToBrowser() {
  if (browser) return browser;

  try {
    browser = await chromium.connectOverCDP(CDP_URL, {
      headless: true,
    });
    sendLog("info", "Playwright conectado ao browser via CDP");
    return browser;
  } catch (error) {
    sendError(`Falha ao conectar ao browser: ${error.message}`);
    throw error;
  }
}

/**
 * Obtém a página do worker (janela separada para automações)
 * Usa cache para manter referência após navegação
 * Identifica por exclusão: qualquer página que NÃO seja a mainWindow (file:// + index.html)
 * @returns {import('playwright-core').Page|null}
 */
function getWorkerPage() {
  // Retorna cache se ainda válido
  if (workerPageRef && !workerPageRef.isClosed()) {
    return workerPageRef;
  }

  if (!browser) return null;
  const context = browser.contexts()[0];
  if (!context) return null;

  const pages = context.pages();

  // MainWindow é identificada por file:// + index.html
  // WorkerWindow é qualquer outra página
  const workerPage = pages.find((page) => {
    const url = page.url();
    const isMainWindow =
      url.startsWith("file://") && url.includes("index.html");
    return !isMainWindow;
  });

  if (workerPage) {
    workerPageRef = workerPage;
    sendLog("info", `Worker page identificada: ${workerPage.url()}`);
  }

  return workerPage || null;
}

/**
 * Aguarda até que uma página com URL contendo o padrão especificado apareça
 */
async function waitForPage(context, urlPattern, timeout = 30000) {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const page = context.pages().find((p) => p.url().includes(urlPattern));
    if (page) return page;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`Timeout aguardando página com URL contendo: ${urlPattern}`);
}

/**
 * Fecha todas as páginas extras, mantendo main e worker
 */
async function closeExtraPages() {
  if (!browser) return;
  const context = browser.contexts()[0];
  if (!context) return;

  const pages = context.pages();
  // Mantém apenas as duas primeiras (main e worker)
  for (let i = 2; i < pages.length; i++) {
    await pages[i].close();
  }
}

/**
 * Seleciona uma opção em um Vue-Multiselect
 */
async function selecionarNoMultiselect(page, inputId, textoOpcao) {
  sendLog("info", `Selecionando "${textoOpcao}" no campo #${inputId}`);

  const container = page.locator(`.multiselect:has(input#${inputId})`);
  await container.waitFor({ state: "visible", timeout: 5000 });
  await container.locator(".multiselect__tags").click();

  const lista = container.locator(".multiselect__content-wrapper");
  const opcao = lista.locator(".multiselect__option", { hasText: textoOpcao });

  try {
    await opcao.waitFor({ state: "visible", timeout: 5000 });
    await opcao.click();
    await lista.waitFor({ state: "hidden", timeout: 3000 });
  } catch (error) {
    throw new Error(
      `Erro ao selecionar "${textoOpcao}" no campo #${inputId}: ${error.message}`,
    );
  }
}

/**
 *
 * @param {string} linhaDigitavel
 * @returns {string}
 *
 * Exemplo: 858800000008577202322025601301216106910000108701
 * Retorna: https://www.grpremissao.fazenda.pr.gov.br/grpremissao/emitindo/pdf/85880000000577202322026013012161091000010870
 */
function getPdfUrl(linhaDigitavel) {
  const codigoPdf = linhaDigitavel
    .match(/.{1,12}/g)
    .map((part) => part.trim().slice(0, -1))
    .join("");
  let url =
    "https://www.grpremissao.fazenda.pr.gov.br/grpremissao/emitindo/pdf/" +
    codigoPdf;
  return url;
}

/**
 * Executa a automação DIFAL-PR na janela worker
 */
async function runDifalPr(payload) {
  const { cadIcms, periodo, valor, dataPagamento } = payload;

  sendProgress(1, "Conectando ao browser");
  await connectToBrowser();

  const workerPage = getWorkerPage();
  if (!workerPage) {
    throw new Error(
      "Janela worker não encontrada. Certifique-se de que foi criada.",
    );
  }

  const context = browser.contexts()[0];

  try {
    sendProgress(2, "Navegando para SEFA PR");
    await workerPage.goto(
      "https://emitirgrpr.sefa.pr.gov.br/arrecadacao/emitir/guiatela",
    );

    sendProgress(3, "Aguardando carregamento");
    try {
      await workerPage.waitForLoadState("networkidle", { timeout: 10000 });
    } catch {
      sendLog("warn", "Timeout networkidle, prosseguindo...");
    }

    // Fecha aviso cookies inicial se existir
    const botaoCookies = workerPage.getByText("Aceitar tudo");
    try {
      await botaoCookies.waitFor({ state: "visible", timeout: 2000 });
      await botaoCookies.click();
      sendLog("info", "Aviso cookies fechado");
    } catch {
      sendLog("info", "Sem aviso cookies bloqueante");
    }

    // Fecha popup inicial se existir
    const botaoPopup = workerPage.getByText("Entendi. Fechar este aviso.");
    try {
      await botaoPopup.waitFor({ state: "visible", timeout: 2000 });
      await botaoPopup.click();
      sendLog("info", "Popup fechado");
    } catch {
      sendLog("info", "Sem popup bloqueante");
    }

    sendProgress(4, "Preenchendo Categoria");
    await selecionarNoMultiselect(workerPage, "codCategoria", "ICMS");
    await selecionarNoMultiselect(workerPage, "codArrecadacao", "1015");

    await workerPage
      .getByRole("button", { name: "Avançar", exact: false })
      .click();

    sendProgress(5, "Preenchendo detalhes");
    await workerPage
      .locator("#id_0_3")
      .waitFor({ state: "visible", timeout: 10000 });

    await workerPage.locator("#id_0_3").fill(cadIcms);
    sendLog("info", `CAD/ICMS: ${cadIcms}`);

    await workerPage.locator("#id_0_4").fill(periodo);
    sendLog("info", `Período: ${periodo}`);

    await workerPage.locator("#id_0_5").fill(valor.toString());
    sendLog("info", `Valor: ${valor}`);

    await selecionarNoMultiselect(workerPage, "id_0_6", dataPagamento);
    sendLog("info", `Data Pagamento: ${dataPagamento}`);

    await workerPage
      .getByRole("button", { name: "Avançar", exact: false })
      .click();

    await workerPage.waitForTimeout(3500);

    // Verifica erros de validação
    const errors = await workerPage
      .locator("#messages>div[role='alert']")
      .all();

    if (errors.length > 0) {
      const errorMessages = await Promise.all(
        errors.map(async (e) => await e.textContent()),
      );
      throw new Error(errorMessages.join(", "));
    }

    sendProgress(6, "Emitindo guia");
    await workerPage
      .getByRole("button", { name: "Emitir Guia", exact: false })
      .click();
    sendLog("info", `Emitindo guia`);

    const frameSefa = workerPage.frameLocator(
      'iframe[src*="emissao-grpr/html/"]',
    );

    sendProgress(7, "Copiando PIX");
    const pixCopiaCola = (
      await frameSefa.locator("#qrcodepix").inputValue()
    ).trim();
    sendLog("info", `PIX: ${pixCopiaCola}`);

    sendProgress(8, "Copiando Linha Digitável");
    const linhaDigitavel = (
      await frameSefa.locator("#linhadigitavel").first().inputValue()
    ).trim();
    sendLog("info", `Linha Digitável: ${linhaDigitavel}`);

    sendProgress(9, "Gerando PDF");

    const urlPdf = getPdfUrl(linhaDigitavel);

    sendLog("info", `PDF: ${urlPdf}`);

    sendProgress(10, "Concluído com sucesso!");
    sendLog("info", `Concluído com sucesso!`);

    sendResult({
      sucesso: true,
      dados: { cadIcms, periodo, valor, dataPagamento },
      pixCopiaCola,
      linhaDigitavel,
      urlPdf,
    });
  } catch (error) {
    sendError(error.message);
    sendResult({
      sucesso: false,
      dados: { cadIcms, periodo, valor, dataPagamento },
      errors: [error.message],
    });
  } finally {
    await closeExtraPages();
    // Volta worker para página em branco
    await workerPage.goto("about:blank");
  }
}

/**
 * Handler principal de mensagens do main process
 */
process.parentPort.on("message", async (e) => {
  const { type, payload } = e.data;

  sendLog("info", `Recebida mensagem: ${type}`);

  try {
    switch (type) {
      case MessageType.RUN_AUTOMATION:
        const { automationType, ...automationPayload } = payload;

        switch (automationType) {
          case "difal-pr":
            await runDifalPr(automationPayload);
            break;
          default:
            sendError(`Automação desconhecida: ${automationType}`);
        }
        break;

      case MessageType.STOP:
        sendLog("info", "Recebido comando de parada");
        process.exit(0);
        break;

      default:
        sendLog("warn", `Mensagem desconhecida: ${type}`);
    }
  } catch (error) {
    sendError(`Erro: ${error.message}`);
  }
});

// Notifica que o worker está pronto
process.parentPort.postMessage({
  type: MessageType.READY,
  timestamp: Date.now(),
});
