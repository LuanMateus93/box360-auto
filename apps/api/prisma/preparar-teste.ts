import { execSync } from 'node:child_process';
import config from '../vitest.config';

// O endereço vem da configuração dos testes, e não do .env: assim este comando nunca mexe no banco
// de desenvolvimento.
const env = { ...process.env, ...config.test?.env };

execSync('npm run db:deploy', { env, stdio: 'inherit' });
execSync('npm run db:seed', { env, stdio: 'inherit' });
