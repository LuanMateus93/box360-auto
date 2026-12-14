import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { NOME_SISTEMA } from '@box360/shared';

export const registro = new OpenAPIRegistry();

// Função, e não uma constante: o documento só fica completo depois que todos os arquivos de rotas
// foram importados, porque é na importação que cada um se registra.
export function gerarDocumento() {
  return new OpenApiGeneratorV3(registro.definitions).generateDocument({
    openapi: '3.0.0',
    info: { title: `${NOME_SISTEMA} — API`, version: '0.1.0' },
  });
}
