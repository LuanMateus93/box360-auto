import { expect, it } from 'vitest';
import '../app';
import { gerarDocumento } from './docs';

// Nos testes a página /docs não existe: sem isto, um schema que o gerador não entende só
// apareceria ao ligar a API em desenvolvimento.
it('gera o documento com as rotas registradas', () => {
  expect(gerarDocumento().paths).toHaveProperty('/health');
});
