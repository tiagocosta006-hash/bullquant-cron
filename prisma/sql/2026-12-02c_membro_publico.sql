-- Conteúdos públicos (vídeos públicos do canal): visíveis a toda a gente na plataforma TCValue.
ALTER TABLE "membro_conteudos" ADD COLUMN "publico" BOOLEAN NOT NULL DEFAULT false;
