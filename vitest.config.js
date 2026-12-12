import { defineConfig } from 'vitest/config';

// O pre-commit roda o Vitest daqui da raiz: sem isto, ele não acharia a configuração de cada projeto
// e os testes rodariam sem as variáveis de ambiente.
export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
  },
});
