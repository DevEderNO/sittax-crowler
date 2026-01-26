/**
 * @fileoverview Rota de API para automação DIFAL PR
 * Delega execução para o worker de automação
 */

const express = require("express");
const router = express.Router();
const { runAutomation } = require("../../services/worker-manager");

/**
 * POST /difal-pr
 * Gera guia DIFAL PR automaticamente via worker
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
  try {
    console.log("[Route] Iniciando automação DIFAL-PR via worker...");

    const { cadIcms, periodo, valor, dataPagamento } = req.body;

    // Valida campos obrigatórios
    if (!cadIcms || !periodo || !valor || !dataPagamento) {
      return res.status(400).json({
        sucesso: false,
        error: "Campos obrigatórios: cadIcms, periodo, valor, dataPagamento",
      });
    }

    // Delega para o worker
    const result = await runAutomation("difal-pr", {
      cadIcms,
      periodo,
      valor,
      dataPagamento,
    });

    if (result.sucesso) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    console.error("[Route] Erro na automação:", error);
    res.status(500).json({
      sucesso: false,
      dados: req.body,
      errors: [error.message],
    });
  }
});

module.exports = router;
