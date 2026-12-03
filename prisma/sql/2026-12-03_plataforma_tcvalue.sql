-- Plataforma TCValue + carteira do Tiago — tudo o que o ramo feat/carteira-tiago
-- acrescenta à BD de produção. Gerado com:
--   prisma migrate diff --from-schema-datamodel <schema do main> --to-schema-datamodel prisma/schema.prisma --script
-- Só CREATE (sem DROP nem ALTER a tabelas existentes). Substitui os três ficheiros
-- 2026-12-02*_membro_*.sql (não aplicar esses também).
-- Correr de uma vez no SQL Editor do Supabase. Está numa transação: se algo
-- já existir, falha tudo e nada fica aplicado a meio.
BEGIN;

-- CreateEnum
CREATE TYPE "carteira_ativo_tipo" AS ENUM ('ACAO', 'ETF');

-- CreateEnum
CREATE TYPE "carteira_movimento_tipo" AS ENUM ('INICIO', 'ENTRADA', 'REFORCO', 'REDUCAO', 'SAIDA');

-- CreateEnum
CREATE TYPE "membro_conteudo_tipo" AS ENUM ('VIDEO', 'PODCAST', 'ANALISE', 'DOSSIE');

-- CreateTable
CREATE TABLE "carteira_posicoes" (
    "ticker" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "carteira_ativo_tipo" NOT NULL DEFAULT 'ACAO',
    "peso" DECIMAL(8,6) NOT NULL,
    "desde" DATE NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carteira_posicoes_pkey" PRIMARY KEY ("ticker")
);

-- CreateTable
CREATE TABLE "carteira_movimentos" (
    "id" TEXT NOT NULL,
    "tipo" "carteira_movimento_tipo" NOT NULL,
    "ticker" TEXT,
    "nome" TEXT,
    "pesoAntes" DECIMAL(8,6),
    "pesoDepois" DECIMAL(8,6),
    "porque" TEXT NOT NULL,
    "feitoEm" DATE NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "avisoPrivadoEm" TIMESTAMP(3),
    "avisoPublicoEm" TIMESTAMP(3),

    CONSTRAINT "carteira_movimentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membro_conteudos" (
    "id" TEXT NOT NULL,
    "tipo" "membro_conteudo_tipo" NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "corpo" TEXT,
    "youtubeId" TEXT,
    "ficheiroUrl" TEXT,
    "serieId" TEXT,
    "episodio" INTEGER,
    "audioUrl" TEXT,
    "duracaoSeg" INTEGER,
    "capaUrl" TEXT,
    "publico" BOOLEAN NOT NULL DEFAULT false,
    "ticker" TEXT,
    "publicadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "avisoPrivadoEm" TIMESTAMP(3),

    CONSTRAINT "membro_conteudos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membro_series" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "capaUrl" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membro_series_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "carteira_movimentos_feitoEm_idx" ON "carteira_movimentos"("feitoEm");

-- CreateIndex
CREATE INDEX "membro_conteudos_tipo_publicadoEm_idx" ON "membro_conteudos"("tipo", "publicadoEm");

-- CreateIndex
CREATE INDEX "membro_conteudos_ticker_idx" ON "membro_conteudos"("ticker");

-- CreateIndex
CREATE INDEX "membro_conteudos_serieId_episodio_idx" ON "membro_conteudos"("serieId", "episodio");

-- CreateIndex
CREATE UNIQUE INDEX "membro_series_slug_key" ON "membro_series"("slug");

-- AddForeignKey
ALTER TABLE "membro_conteudos" ADD CONSTRAINT "membro_conteudos_serieId_fkey" FOREIGN KEY ("serieId") REFERENCES "membro_series"("id") ON DELETE SET NULL ON UPDATE CASCADE;


COMMIT;
