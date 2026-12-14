import { PERMISSOES } from '@box360/shared';
import { afterAll, expect, it } from 'vitest';
import { prisma } from '../src/shared/db/prisma';

afterAll(() => prisma.$disconnect());

it('o seed coloca no banco todas as permissões da lista', async () => {
  expect(await prisma.permissao.count()).toBe(PERMISSOES.length);
});
