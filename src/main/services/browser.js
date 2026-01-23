/**
 * @fileoverview Conexão com o browser via CDP (Chrome DevTools Protocol)
 */

const { chromium } = require("playwright-core");

let browser = null;

/**
 * Conecta ao browser Electron via CDP (Chrome DevTools Protocol)
 * @param {string} cdpUrl - URL do endpoint CDP (ex: http://localhost:9222)
 * @returns {Promise<import('playwright-core').Browser>} Instância do browser Playwright
 */
async function connectToBrowser(cdpUrl = "http://localhost:9222") {
  try {
    browser = await chromium.connectOverCDP(cdpUrl, {
      headless: true,
    });
    console.log("✅ Playwright conectado ao browser Electron");
    return browser;
  } catch (error) {
    console.error("❌ Falha ao conectar o Playwright:", error);
    throw error;
  }
}

/**
 * Retorna a instância atual do browser
 * @returns {import('playwright-core').Browser|null}
 */
function getBrowser() {
  return browser;
}

/**
 * Retorna o contexto principal do browser
 * @returns {import('playwright-core').BrowserContext|null}
 */
function getContext() {
  if (!browser) return null;
  return browser.contexts()[0];
}

/**
 * Retorna a página principal do contexto
 * @returns {import('playwright-core').Page|null}
 */
function getMainPage() {
  const context = getContext();
  if (!context) return null;
  return context.pages()[0];
}

/**
 * Fecha todas as páginas extras, mantendo apenas a principal
 * @param {import('playwright-core').Page} mainPage - Página que deve permanecer aberta
 */
async function closeExtraPages(mainPage) {
  const context = getContext();
  if (!context) return;

  const pages = context.pages();
  for (const page of pages) {
    if (page !== mainPage) {
      await page.close();
    }
  }
}

/**
 * Aguarda até que uma página com URL contendo o padrão especificado apareça
 * @param {import('playwright-core').BrowserContext} context - Contexto do browser
 * @param {string} urlPattern - Padrão a ser encontrado na URL
 * @param {number} timeout - Timeout em ms (padrão: 30000)
 * @returns {Promise<import('playwright-core').Page>} A página encontrada
 */
async function waitForPage(context, urlPattern, timeout = 30000) {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const page = context.pages().find((p) => p.url().includes(urlPattern));
    if (page) {
      return page;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`Timeout aguardando página com URL contendo: ${urlPattern}`);
}

/**
 * Retorna a URL da página encontrada
 * @param {import('playwright-core').BrowserContext} context - Contexto do browser
 * @param {string} urlPattern - Padrão a ser encontrado na URL
 * @returns {Promise<string>} URL da página encontrada
 */
async function getPageUrl(context, urlPattern) {
  const page = await waitForPage(context, urlPattern);
  return page.url();
}

module.exports = {
  connectToBrowser,
  getBrowser,
  getContext,
  getMainPage,
  closeExtraPages,
  waitForPage,
  getPageUrl,
};
