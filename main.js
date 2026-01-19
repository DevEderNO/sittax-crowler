const { app, BrowserWindow } = require("electron");
const { connectToBrowser } = require("./services/browser");
const { startServer } = require("./server");

let mainWindow;

// Configuração de debug remoto para conexão do Playwright
app.commandLine.appendSwitch("remote-debugging-port", "9222");
app.commandLine.appendSwitch("remote-allow-origins", "*");

/**
 * Cria a janela principal do Electron
 */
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
  return mainWindow;
}

/**
 * Inicializa a aplicação
 */
async function initialize() {
  try {
    await createWindow();
    await connectToBrowser("http://localhost:9222");
    await startServer(3000);
  } catch (error) {
    console.error("Erro na inicialização:", error);
    process.exit(1);
  }
}

// Event handlers do Electron
app.whenReady().then(initialize);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
