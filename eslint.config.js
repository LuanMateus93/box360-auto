// @ts-check

import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/generated/']),

  js.configs.recommended,

  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Os .js soltos (como este arquivo) não estão em nenhum tsconfig: sem isto, as regras
  // que usam tipos dão erro de "arquivo fora do projeto".
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Por último, para desligar as regras de formato que brigariam com o Prettier.
  prettier,
);
