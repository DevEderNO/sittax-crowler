/**
 * @fileoverview Rota de API para automação DIFAL PR
 */

const express = require("express");
const path = require("path");
const router = express.Router();
const {
  getContext,
  closeExtraPages,
  waitForPage,
  getPageUrl,
} = require("../../services/browser");
const { selecionarNoMultiselect, MultipleErrors } = require("./utils");
const config = require("../../config");

/**
 * POST /difal-pr
 * Gera guia DIFAL PR automaticamente
 *
 * Body esperado:
 * {
 *   cadIcms: string,      // CAD/ICMS
 *   periodo: string,      // Período (mm/yyyy)
 *   valor: number,        // Valor
 *   dataPagamento: string // Data de pagamento
 * }
 */
router.post("/", async (req, res) => {
  const context = getContext();

  if (!context) {
    return res.status(500).json({ error: "Browser não está conectado" });
  }

  try {
    console.log("Iniciando automação...");

    const { cadIcms, periodo, valor, dataPagamento } = req.body;

    const window = context.pages()[0];

    await window.goto(
      "https://emitirgrpr.sefa.pr.gov.br/arrecadacao/emitir/guiatela",
    );

    console.log("Aguardando carregamento da página...");
    try {
      await window.waitForLoadState("networkidle", { timeout: 10000 });
    } catch (e) {
      console.log("Aviso: Timeout aguardando networkidle, prosseguindo...");
    }

    // Fecha popup inicial se existir
    const botaoPopup = window.getByText("Entendi. Fechar este aviso.");
    try {
      await botaoPopup.waitFor({ state: "visible", timeout: 5000 });
      await botaoPopup.click();
      console.log("Popup fechado.");
    } catch {
      console.log("Nenhum popup bloqueante encontrado.");
    }

    // Preenchimento do formulário inicial
    console.log("Passo 1: Categoria e Arrecadação");
    await selecionarNoMultiselect(window, "codCategoria", "ICMS");
    await selecionarNoMultiselect(window, "codArrecadacao", "1015");

    await window.getByRole("button", { name: "Avançar", exact: false }).click();

    // Preenchimento dos detalhes
    console.log("Passo 2: Detalhes da Guia");

    // Esperar a transição
    await window
      .locator("#id_0_3")
      .waitFor({ state: "visible", timeout: 10000 });

    console.log(`Preenchendo CAD/ICMS: ${cadIcms}`);
    await window.locator("#id_0_3").fill(cadIcms);

    console.log(`Preenchendo Período: ${periodo}`);
    await window.locator("#id_0_4").fill(periodo);

    console.log(`Preenchendo Valor: ${valor}`);
    await window.locator("#id_0_5").fill(valor.toString());

    console.log(`Selecionando Data Pagamento: ${dataPagamento}`);
    await selecionarNoMultiselect(window, "id_0_6", dataPagamento);

    await window.getByRole("button", { name: "Avançar", exact: false }).click();

    await window.waitForTimeout(3500);

    const errors = await window.locator("#messages>div[role='alert']").all();

    if (errors.length > 0) {
      const errorMessages = await Promise.all(
        errors.map(async (e) => await e.textContent()),
      );
      console.log("Erro encontrado:", errorMessages);
      throw new Error(errorMessages.join(", "));
    }

    await window
      .getByRole("button", { name: "Emitir Guia", exact: false })
      .click();

    const frameSefa = window.frameLocator('iframe[src*="emissao-grpr/html/"]');

    await frameSefa.locator("#copiarPix").click();

    const pixCopiaCola = await window.evaluate(() => {
      return navigator.clipboard.readText();
    });

    console.log("Conteúdo do clipboard:", pixCopiaCola);

    await window.waitForTimeout(500);

    await frameSefa.locator("#copiarLD").click();

    const linhaDigitavel = await window.evaluate(() => {
      return navigator.clipboard.readText();
    });

    console.log("Conteúdo do clipboard LD:", linhaDigitavel);

    await window.waitForTimeout(500);

    await frameSefa
      .getByRole("button", { name: "Salvar PDF", exact: false })
      .click();

    await waitForPage(context, "/pdf");

    const urlPdf = await getPageUrl(context, "/pdf");

    res.json({
      sucesso: true,
      dados: req.body,
      pixCopiaCola,
      linhaDigitavel,
      urlPdf,
    });
  } catch (error) {
    console.error("Erro na automação:", error);
    res.status(500).json({
      sucesso: false,
      dados: req.body,
      errors: error instanceof MultipleErrors ? error.errors : [error.message],
    });
  } finally {
    // Fechar outras abas deixando apenas a página principal aberta
    const mainPage = context.pages()[0];
    await closeExtraPages(mainPage);

    // Volta para o painel de automação (index.html)
    await mainPage.goto(`file://${config.paths.rendererIndex}`);
  }
});

module.exports = router;
