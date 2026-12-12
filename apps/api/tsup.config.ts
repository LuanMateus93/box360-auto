import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  clean: true,
  // O shared não tem build próprio: sem embutir, o node tentaria rodar o TypeScript dele e quebraria.
  noExternal: ['@box360/shared'],
});
