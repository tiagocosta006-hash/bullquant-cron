-- Séries com episódios, podcasts e dossiês (área de membros TCValue).
ALTER TYPE "membro_conteudo_tipo" ADD VALUE IF NOT EXISTS 'PODCAST';
ALTER TYPE "membro_conteudo_tipo" ADD VALUE IF NOT EXISTS 'DOSSIE';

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
CREATE UNIQUE INDEX "membro_series_slug_key" ON "membro_series"("slug");

ALTER TABLE "membro_conteudos"
  ADD COLUMN "serieId" TEXT,
  ADD COLUMN "episodio" INTEGER,
  ADD COLUMN "audioUrl" TEXT,
  ADD COLUMN "duracaoSeg" INTEGER,
  ADD COLUMN "capaUrl" TEXT;
DROP INDEX IF EXISTS "membro_conteudos_colecao_idx";
ALTER TABLE "membro_conteudos" DROP COLUMN IF EXISTS "colecao";
CREATE INDEX "membro_conteudos_serieId_episodio_idx" ON "membro_conteudos"("serieId", "episodio");
ALTER TABLE "membro_conteudos" ADD CONSTRAINT "membro_conteudos_serieId_fkey"
  FOREIGN KEY ("serieId") REFERENCES "membro_series"("id") ON DELETE SET NULL ON UPDATE CASCADE;
