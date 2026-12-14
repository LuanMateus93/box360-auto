import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../../config/env';
import { PrismaClient } from '../../generated/prisma/client';

// Um só para a API inteira: cada PrismaClient abre o seu próprio grupo de conexões, e o banco aceita
// um número limitado delas.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});
