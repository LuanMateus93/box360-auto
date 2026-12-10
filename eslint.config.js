// @ts-check
// Configuração do ESLint para todo o monorepo (formato "flat config").
// O ESLint aponta erros e más práticas no código; o formato (aspas, espaços) é com o Prettier.
// O "@ts-check" da primeira linha faz o editor conferir os tipos deste arquivo.

import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Código gerado pelo build (dist) e pelos relatórios de teste (coverage): não é escrito à mão.
  // A node_modules o ESLint já ignora sozinho.
  globalIgnores(['**/dist/', '**/coverage/']),

  // Regras básicas do JavaScript: variável não usada, código que nunca roda etc.
  js.configs.recommended,

  // Regras do TypeScript que usam os tipos do código (ex.: promessa sem await, com a
  // no-floating-promises). Também ensina o ESLint a ler arquivos .ts.
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        // Acha sozinho o tsconfig.json de cada workspace para saber os tipos de cada arquivo.
        projectService: true,
        // Pasta de onde procurar os tsconfig: a raiz do monorepo (onde está este arquivo).
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Arquivos .js soltos (como este) não estão em nenhum tsconfig: ficam sem as regras que
  // precisam de tipos, senão o ESLint dá erro de "arquivo fora do projeto".
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Sempre por último: desliga as regras de formato que brigariam com o Prettier.
  prettier,
);
