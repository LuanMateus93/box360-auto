// Primeiro import de todos: os imports rodam na ordem em que aparecem, e o env.ts (puxado pelo app
// e pelo logger) lê o process.env assim que carrega. Fica só aqui, e não no env.ts, para os testes,
// que importam o app sem passar por este arquivo, nunca lerem o .env de quem está programando.
import 'dotenv/config';
import { NOME_SISTEMA } from '@box360/shared';
import { criarApp } from './app';
import { env } from './config/env';
import { logger } from './shared/logger';

criarApp().listen(env.PORT, (erro) => {
  // No Express 5, o erro ao abrir a porta (ex.: porta em uso) chega aqui em vez de ser lançado.
  if (erro) throw erro;
  logger.info(`${NOME_SISTEMA}: API ouvindo na porta ${env.PORT}`);
});
