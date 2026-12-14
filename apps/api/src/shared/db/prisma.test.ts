import { afterAll, expect, it } from 'vitest';
import { prisma } from './prisma';

afterAll(() => prisma.$disconnect());

it('conversa com o PostgreSQL', async () => {
  expect(await prisma.$queryRaw`SELECT 1 AS resposta`).toEqual([{ resposta: 1 }]);
});
