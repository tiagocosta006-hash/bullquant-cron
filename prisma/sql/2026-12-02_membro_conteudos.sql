-- CreateEnum
CREATE TYPE "membro_conteudo_tipo" AS ENUM ('VIDEO', 'ANALISE');
-- CreateTable
CREATE TABLE "membro_conteudos" (
    "id" TEXT NOT NULL,
    "tipo" "membro_conteudo_tipo" NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "corpo" TEXT,
    "youtubeId" TEXT,
    "ficheiroUrl" TEXT,
    "ticker" TEXT,
    "publicadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "avisoPrivadoEm" TIMESTAMP(3),
    CONSTRAINT "membro_conteudos_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE INDEX "membro_conteudos_tipo_publicadoEm_idx" ON "membro_conteudos"("tipo", "publicadoEm");
-- CreateIndex
CREATE INDEX "membro_conteudos_ticker_idx" ON "membro_conteudos"("ticker");
-- Séries (filas estilo Netflix)
ALTER TABLE "membro_conteudos" ADD COLUMN "colecao" TEXT;
CREATE INDEX "membro_conteudos_colecao_idx" ON "membro_conteudos"("colecao");
