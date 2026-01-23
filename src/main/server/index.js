/**
 * @fileoverview Servidor Express para API REST
 */

const express = require("express");
const cors = require("cors");
const difalPrRouter = require("../automations/difal-pr/route");

const app = express();

// Middlewares
app.use(express.json());
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-Requested-With"],
  }),
);

// Registrar rotas
app.use("/difal-pr", difalPrRouter);

// Rota de health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * Inicia o servidor Express
 * @param {number} port - Porta para o servidor
 * @returns {Promise<import('http').Server>}
 */
function startServer(port = 3000) {
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`🚀 Servidor rodando em http://localhost:${port}`);
      resolve(server);
    });
  });
}

module.exports = {
  app,
  startServer,
};
