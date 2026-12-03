/**
 * Põe o ebook "As minhas regras para escolher empresas" na plataforma TCValue
 * (/membros): um conteúdo só, com o PDF para descarregar, como episódio 2 da
 * série "Começa aqui" (a seguir ao vídeo de apresentação do grupo).
 *
 * O PDF vai para o bucket PRIVADO "membros" do Supabase (Storage → membros →
 * ebook/) e só é servido a membros, por /api/membros/ficheiro/<id>, com link
 * assinado de 60 s. A capa está em public/membros/ebook/capa.jpg.
 *
 * Idempotente (id fixo "ebook-regras"): correr outra vez atualiza o título,
 * o resumo e o ficheiro, sem duplicar e sem mexer na data de publicação.
 *
 * Correr:  DATABASE_URL=... npx tsx scripts/importar_ebook_membros.ts
 * Outro ficheiro:  EBOOK_PDF=storage:ebook/<nome>.pdf (ou https://…)
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const ID = "ebook-regras"
const PDF = process.env.EBOOK_PDF?.trim() || "storage:ebook/as-minhas-regras-para-escolher-empresas_v4.pdf"

async function main() {
  if (!PDF.startsWith("storage:") && !PDF.startsWith("https://")) throw new Error("EBOOK_PDF tem de ser storage:<caminho> ou https://")

  const serie = await prisma.membroSerie.findUnique({ where: { slug: "comeca-aqui" }, select: { id: true } })
  const dados = {
    tipo: "ANALISE" as const,
    titulo: "Ebook: as minhas regras para escolher empresas",
    resumo: "O método que uso para decidir se uma empresa merece o meu dinheiro: as regras, como estudo um negócio, quando vendo e os erros que cometi. São as regras por trás da carteira.",
    ficheiroUrl: PDF,
    capaUrl: "/membros/ebook/capa.jpg",
    serieId: serie?.id ?? null,
    episodio: serie ? 2 : null,
  }
  await prisma.membroConteudo.upsert({ where: { id: ID }, create: { id: ID, ...dados }, update: dados })
  console.log(`Ebook em /membros/${ID}${serie ? " (Começa aqui, ep. 2)" : ""} → ${PDF}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
