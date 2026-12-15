import type { Request, Response } from 'express';
import type { Logger } from 'pino';
import pinoHttp from 'pino-http';
import { logger } from '../logger';

export function criarRegistroDeRequisicoes(log: Logger) {
  return pinoHttp<Request, Response>({
    logger: log,
    // Por padrão tudo sai como info; com o nível pelo status, dá para filtrar os erros no Render.
    customLogLevel: (req, res, erro) => {
      if (erro || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      // O Render chama o /health a cada 5 segundos: em info, essas linhas esconderiam as outras.
      if (req.path === '/health') return 'debug';
      return 'info';
    },
    serializers: {
      // O pino-http grava a requisição na chegada, antes de o Express escolher a rota. O endereço
      // chamado traria o token do caminho (/convites/abc123) e os valores da busca (?cpf=...), então
      // ele fica de fora e entra no fim, já como modelo da rota (ver dadosDaRota).
      // Dos cabeçalhos entra só o User-Agent: os outros trazem o IP de quem chama, os cookies e o
      // Referer, o endereço da tela, que pode ter um token (/redefinir-senha/abc123).
      req: (req: { id: unknown; method: string; headers: Record<string, unknown> }) => ({
        id: req.id,
        method: req.method,
        userAgent: req.headers['user-agent'],
      }),
      // Os cabeçalhos da resposta (os do helmet) ocupavam cerca de 1,2 KB em cada linha de log.
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
    customSuccessObject: (req, _res, valor: Record<string, unknown>) => ({
      ...valor,
      ...dadosDaRota(req),
    }),
    customErrorObject: (req, _res, _erro, valor: Record<string, unknown>) => ({
      ...valor,
      ...dadosDaRota(req),
    }),
  });
}

export const registrarRequisicoes = criarRegistroDeRequisicoes(logger);

// O modelo da rota (/convites/:token) no lugar do endereço chamado: os valores do caminho ficam só
// nos params, onde os camposEscondidos do logger os alcançam, e da busca entram só os nomes dos filtros.
function dadosDaRota(req: Request) {
  const modelo = (req.route as { path: string } | undefined)?.path;
  // Sem modelo, nenhuma rota atendeu (404): sobra o caminho chamado, já sem a query.
  const rota = modelo === undefined ? req.path : `${req.baseUrl}${modelo}`;
  const filtros = Object.keys(req.query);

  return {
    rota: `${req.method} ${rota}`,
    params: Object.keys(req.params).length > 0 ? req.params : undefined,
    filtros: filtros.length > 0 ? filtros : undefined,
  };
}
