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

  // Regras do TypeScript (ex.: "any" explícito). Também ensina o ESLint a ler arquivos .ts.
  tseslint.configs.recommended,

  // Sempre por último: desliga as regras de formato que brigariam com o Prettier.
  prettier,
);
