import pinoHttp from 'pino-http';
import { logger } from '../logger';

export const registrarRequisicoes = pinoHttp({
  logger,
  // Por padrão tudo sai como info; com o nível pelo status, dá para filtrar os erros no Render.
  customLogLevel: (_req, res, erro) => {
    if (erro || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  serializers: {
    // Os cabeçalhos da resposta (os do helmet) ocupavam cerca de 1,2 KB em cada linha de log.
    res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
  },
});
