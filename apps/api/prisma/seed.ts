import { PERMISSOES } from '@box360/shared';
import { prisma } from '../src/shared/db/prisma';

for (const { codigo, modulo, nome } of PERMISSOES) {
  await prisma.permissao.upsert({
    where: { codigo },
    create: { codigo, modulo, nome },
    update: { modulo, nome },
  });
}

console.log(`${PERMISSOES.length} permissões no banco`);
await prisma.$disconnect();
