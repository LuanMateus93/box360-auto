-- CreateEnum
CREATE TYPE "tipo_documento" AS ENUM ('CPF', 'CNPJ');

-- CreateEnum
CREATE TYPE "tipo_credencial" AS ENUM ('usuario', 'cliente');

-- CreateEnum
CREATE TYPE "tipo_usuario" AS ENUM ('dono_principal', 'socio', 'funcionario');

-- CreateEnum
CREATE TYPE "status_usuario" AS ENUM ('convidado', 'ativo', 'inativo');

-- CreateEnum
CREATE TYPE "tipo_assinatura" AS ENUM ('mensal', 'semestral', 'anual');

-- CreateEnum
CREATE TYPE "status_assinatura" AS ENUM ('em_teste', 'ativa', 'em_atraso', 'bloqueada', 'cancelada');

-- CreateTable
CREATE TABLE "oficina" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "nome_fantasia" TEXT NOT NULL,
    "razao_social" TEXT,
    "documento_cifrado" TEXT NOT NULL,
    "documento_hash" TEXT NOT NULL,
    "tipo_documento" "tipo_documento" NOT NULL,
    "telefone" TEXT NOT NULL,
    "email" TEXT,
    "cep" TEXT NOT NULL,
    "logradouro" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "complemento" TEXT,
    "bairro" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "logo_url" TEXT,
    "usa_localizacao" BOOLEAN NOT NULL DEFAULT false,
    "fuso_horario" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "ultimo_numero_os" INTEGER NOT NULL DEFAULT 0,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "oficina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credencial" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "email" TEXT NOT NULL,
    "senha_hash" TEXT,
    "google_id" TEXT,
    "tipo" "tipo_credencial" NOT NULL,
    "aceite_termos_em" TIMESTAMPTZ(3),
    "versao_termos" TEXT,
    "ultimo_login_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "credencial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "oficina_id" UUID NOT NULL,
    "credencial_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "tipo" "tipo_usuario" NOT NULL,
    "status" "status_usuario" NOT NULL,
    "data_entrada" DATE NOT NULL,
    "data_saida" DATE,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assinatura" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "oficina_id" UUID NOT NULL,
    "tipo" "tipo_assinatura",
    "valor" DECIMAL(12,2),
    "renovacoes_restantes_com_desconto" INTEGER,
    "status" "status_assinatura" NOT NULL DEFAULT 'em_teste',
    "data_fim_teste" DATE NOT NULL,
    "data_inicio" DATE,
    "data_proxima_cobranca" DATE,
    "inicio_carencia" DATE,
    "gateway_customer_id" TEXT,
    "gateway_subscription_id" TEXT,
    "cartao_tipo" TEXT,
    "cartao_bandeira" TEXT,
    "cartao_final" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "assinatura_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "oficina_documento_hash_key" ON "oficina"("documento_hash");

-- CreateIndex
CREATE UNIQUE INDEX "credencial_email_key" ON "credencial"("email");

-- CreateIndex
CREATE UNIQUE INDEX "credencial_google_id_key" ON "credencial"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_credencial_id_key" ON "usuario"("credencial_id");

-- CreateIndex
CREATE INDEX "usuario_oficina_id_idx" ON "usuario"("oficina_id");

-- CreateIndex
CREATE UNIQUE INDEX "assinatura_oficina_id_key" ON "assinatura"("oficina_id");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_credencial_id_fkey" FOREIGN KEY ("credencial_id") REFERENCES "credencial"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinatura" ADD CONSTRAINT "assinatura_oficina_id_fkey" FOREIGN KEY ("oficina_id") REFERENCES "oficina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- O Prisma não escreve índice parcial: este garante um dono principal por oficina.
CREATE UNIQUE INDEX "usuario_um_dono_principal_por_oficina"
  ON "usuario" ("oficina_id")
  WHERE "tipo" = 'dono_principal';
