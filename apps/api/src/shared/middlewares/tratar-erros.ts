import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { DadosInvalidos, ErroApp } from '../erros';

export const tratarErros: ErrorRequestHandler = (erro: unknown, _req, res, next) => {
  // A resposta já começou a ir: não dá mais para trocar o status, então o Express encerra a conexão.
  if (res.headersSent) {
    next(erro);
    return;
  }

  const erroApp = paraErroApp(erro);
  if (erroApp.status >= 500) {
    // O pino-http registra este erro, com a pilha, na própria linha de log da requisição.
    // A resposta leva só a mensagem genérica: o detalhe pode revelar o banco, o SQL ou o código.
    res.err = erro instanceof Error ? erro : new Error(String(erro));
  }

  res.status(erroApp.status).json({
    erro: { codigo: erroApp.codigo, mensagem: erroApp.message, campos: erroApp.campos },
  });
};

function paraErroApp(erro: unknown): ErroApp {
  if (erro instanceof ErroApp) return erro;
  if (erro instanceof z.ZodError) {
    // Sem caminho, o erro é do corpo inteiro (ex.: não veio nada): vai na mensagem, e não num campo.
    const doCorpo = erro.issues.find((problema) => problema.path.length === 0);
    return new DadosInvalidos(camposDoZod(erro), doCorpo?.message);
  }
  return deErroHttp(erro) ?? new ErroApp(500, 'ERRO_INTERNO', 'Erro inesperado. Tente de novo.');
}

// O flattenError junta tudo pelo primeiro nível ("dono"), e a tela não saberia qual campo marcar.
function camposDoZod(erro: z.ZodError): Record<string, string[]> {
  const campos: Record<string, string[]> = {};
  for (const problema of erro.issues) {
    if (problema.path.length === 0) continue;
    (campos[problema.path.join('.')] ??= []).push(problema.message);
  }
  return campos;
}

// O express.json recusa o corpo antes de qualquer rota, com um erro que já traz o status 4xx.
// Sem isto, um JSON quebrado viraria 500.
// O "expose: true" (marca do pacote http-errors, usado pelo express.json) separa esse erro do de outras
// bibliotecas: um 401 vindo de um serviço externo não é culpa de quem chamou a API, então vira 500.
function deErroHttp(erro: unknown): ErroApp | undefined {
  if (
    typeof erro !== 'object' ||
    erro === null ||
    !('expose' in erro) ||
    erro.expose !== true ||
    !('status' in erro) ||
    typeof erro.status !== 'number' ||
    erro.status >= 500
  ) {
    return undefined;
  }
  if ('type' in erro && erro.type === 'entity.too.large') {
    return new ErroApp(413, 'CORPO_GRANDE_DEMAIS', 'O corpo da requisição é grande demais.');
  }
  if ('type' in erro && erro.type === 'entity.parse.failed') {
    return new ErroApp(400, 'JSON_INVALIDO', 'O corpo da requisição não é um JSON válido.');
  }
  return new ErroApp(erro.status, 'REQUISICAO_INVALIDA', 'Não foi possível ler a requisição.');
}
