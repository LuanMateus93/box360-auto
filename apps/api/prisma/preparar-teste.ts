import { execSync } from 'node:child_process';
import config from '../vitest.config';

// O endereço vem da configuração dos testes, e não do .env: assim este comando nunca mexe no banco
// de desenvolvimento.
// A DIRECT_URL também é trocada porque o prisma.config.ts dá preferência a ela.
const envDeTeste = config.test?.env;
const env = { ...process.env, ...envDeTeste, DIRECT_URL: envDeTeste?.DATABASE_URL };

execSync('npm run db:deploy', { env, stdio: 'inherit' });
execSync('npm run db:seed', { env, stdio: 'inherit' });
