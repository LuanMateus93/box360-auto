import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Aqui, e não num .env.test: o .gitignore ignora os .env.*, e o CI ficaria sem eles.
    // São valores de teste, sem segredo.
    env: {
      NODE_ENV: 'test',
      PORT: '3333',
      CORS_ORIGINS: 'http://localhost:3000',
      // Sem isto, cada teste imprimiria as linhas de log no meio do resultado.
      LOG_LEVEL: 'silent',
      DATABASE_URL: 'postgresql://box360:box360@localhost:5434/box360_teste',
      SENHA_PEPPER: 'pepper-so-para-os-testes-sem-segredo',
      DOCUMENTO_CHAVE: '0'.repeat(64),
      DOCUMENTO_CHAVE_BUSCA: '1'.repeat(64),
      JWT_SEGREDO: '2'.repeat(64),
    },
  },
});
