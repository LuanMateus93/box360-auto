import { criarApp } from './app';
import { logger } from './shared/logger';

const porta = 3333; // TODO: ler da variável de ambiente

criarApp().listen(porta, (erro) => {
  // No Express 5, o erro ao abrir a porta (ex.: porta em uso) chega aqui em vez de ser lançado.
  if (erro) throw erro;
  logger.info(`API ouvindo na porta ${porta}`);
});
