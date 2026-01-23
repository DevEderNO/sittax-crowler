/**
 * @fileoverview Utilitários específicos para automação DIFAL PR
 */

/**
 * Seleciona uma opção em um Vue-Multiselect baseado no ID do input.
 * @param {import('playwright-core').Page | import('playwright-core').FrameLocator} scope - Pode ser a 'page' ou um 'frameLocator'
 * @param {string} inputId - O ID do input (ex: 'codCategoria')
 * @param {string} textoOpcao - O texto que você deseja clicar (ex: 'ICMS')
 */
async function selecionarNoMultiselect(scope, inputId, textoOpcao) {
  console.log(`Aguardando campo #${inputId} ficar disponível...`);

  // 1. Localiza o contêiner
  const container = scope.locator(`.multiselect:has(input#${inputId})`);

  // 2. Aguarda o campo estar "atachado" e visível
  await container.waitFor({ state: "visible", timeout: 10000 });

  // 3. Clica para abrir o dropdown
  await container.locator(".multiselect__tags").click();

  // 4. Localiza a opção
  const lista = container.locator(".multiselect__content-wrapper");
  const opcao = lista.locator(".multiselect__option", { hasText: textoOpcao });

  try {
    // 5. Espera a lista abrir e a opção aparecer
    await opcao.waitFor({ state: "visible", timeout: 5000 });
    await opcao.click();
    console.log(`Selecionado: ${textoOpcao}`);

    // 6. Aguarda o dropdown fechar
    await lista.waitFor({ state: "hidden", timeout: 3000 });
  } catch (error) {
    console.error(
      `Erro ao selecionar "${textoOpcao}" no campo #${inputId}. Verifique se o texto está correto.`,
    );
    throw error;
  }
}

/**
 * Erro customizado para múltiplos erros de validação
 */
class MultipleErrors extends Error {
  /**
   * @param {string} message - Mensagem de erro separada por vírgulas
   */
  constructor(message) {
    super(message);
    this.name = "MultipleErrors";
    this.errors = message.split(",");
  }
}

module.exports = { selecionarNoMultiselect, MultipleErrors };
