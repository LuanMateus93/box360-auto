-- CreateEnum
CREATE TYPE "app_sessao" AS ENUM ('web', 'pwa');

-- CreateTable
CREATE TABLE "sessao" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "credencial_id" UUID NOT NULL,
    "app" "app_sessao" NOT NULL,
    "dispositivo" TEXT,
    "ultimo_uso_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "revogada_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_token" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "sessao_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "usado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "refresh_token_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sessao_credencial_id_idx" ON "sessao"("credencial_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_token_token_hash_key" ON "refresh_token"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_token_sessao_id_idx" ON "refresh_token"("sessao_id");

-- AddForeignKey
ALTER TABLE "sessao" ADD CONSTRAINT "sessao_credencial_id_fkey" FOREIGN KEY ("credencial_id") REFERENCES "credencial"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_token" ADD CONSTRAINT "refresh_token_sessao_id_fkey" FOREIGN KEY ("sessao_id") REFERENCES "sessao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
