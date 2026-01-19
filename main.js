const { app, BrowserWindow } = require("electron");
const express = require("express");
const server = express();
server.use(express.json());
const port = 3000;
const { chromium } = require("playwright");
const { selecionarNoMultiselect } = require("./difal-pr-utils");

let mainWindow;
let browser; // Instância do Playwright Chromium

// 1. IMPORTANTE: Definir a porta de debug antes do app estar pronto
app.commandLine.appendSwitch("remote-debugging-port", "9222");
app.commandLine.appendSwitch("remote-allow-origins", "*");

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
    },
  });

  await mainWindow.loadFile("index.html");
}

server.post("/difal-pr", async (req, res) => {
  const context = browser.contexts()[0];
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
    await window.locator("#id_0_5").fill(valor);

    console.log(`Selecionando Data Pagamento: ${dataPagamento}`);
    await selecionarNoMultiselect(window, "id_0_6", dataPagamento);

    await window.getByRole("button", { name: "Avançar", exact: false }).click();

    await window
      .getByRole("button", { name: "Emitir Guia", exact: false })
      .click();

    await window.waitForTimeout(3500);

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

    await window.waitForTimeout(5000);

    const urlPdf = context
      .pages()
      .find((p) => p.url().includes("/pdf"))
      .url();

    res.json({
      pixCopiaCola,
      linhaDigitavel,
      dados: req.body,
      urlPdf,
    });
  } catch (error) {
    console.error("Erro na automação:", error);
    // mainWindow.loadFile("index.html");
    res.json({
      error: error.message,
    });
  } finally {
    // fechar outras abas deixando apenas a mainWindow aberta
    context.pages().forEach((p) => {
      if (p !== mainWindow) {
        p.close();
      }
    });
  }
});

app.whenReady().then(async () => {
  await createWindow();

  // EM VEZ DE electron.launch, usamos o chromium.connectOverCDP
  // Isso conecta na porta 9222 que você definiu no remote-debugging-port
  // sem abrir nenhum processo novo.
  try {
    // Guardamos o browser context para usar na rota
    browser = await chromium.connectOverCDP("http://localhost:9222");

    server.listen(port, () => {
      console.log(`🚀 Servidor rodando em http://localhost:${port}`);
    });
  } catch (e) {
    console.error("Falha ao conectar o Playwright:", e);
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
