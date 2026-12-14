-- CreateTable
CREATE TABLE "permissao" (
    "codigo" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "permissao_pkey" PRIMARY KEY ("codigo")
);
