import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // process.env, e não o env() do Prisma: ele dá erro quando a variável falta, e o prisma generate
    // roda no npm install, antes de existir um .env.
    url: process.env.DATABASE_URL,
  },
});
