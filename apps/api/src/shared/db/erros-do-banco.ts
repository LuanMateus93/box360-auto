import { Prisma } from '../../generated/prisma/client';

// O nome do índice único que recusou a gravação. Com o adaptador do pg, o Prisma 7 não diz o campo,
// só o índice (ex.: credencial_email_key).
export function indiceRepetido(erro: unknown): string | undefined {
  if (!(erro instanceof Prisma.PrismaClientKnownRequestError) || erro.code !== 'P2002') {
    return undefined;
  }
  const adaptador = erro.meta?.driverAdapterError as
    { cause?: { constraint?: { index?: string } } } | undefined;
  return adaptador?.cause?.constraint?.index;
}
