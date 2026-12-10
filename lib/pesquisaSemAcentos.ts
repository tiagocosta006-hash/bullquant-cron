import { prisma } from "@/lib/prisma"

/**
 * Pesquisa por nome sem olhar a acentos: "hermes" encontra "Hermès
 * International", "dassault systemes" encontra "Dassault Systèmes".
 *
 * O `contains … mode: 'insensitive'` do Prisma ignora maiúsculas mas não
 * acentos, e quase ninguém escreve o è. Em vez de pôr a extensão `unaccent`
 * na base (alteração à mão), usa-se o `translate` nativo do Postgres nos dois
 * lados. Devolve os ids para juntar ao OR da consulta principal; com ~600
 * empresas a leitura sequencial é desprezável.
 */
const COM = "àáâãäåāçćčèéêëēěìíîïīñńòóôõöøōùúûüūýÿšžł"
const SEM = "aaaaaaaccceeeeeeiiiiinnooooooouuuuuyyszl"

export function semAcentos(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/ł/g, "l").toLowerCase()
}

export async function idsPorNomeSemAcentos(q: string, limite = 40): Promise<string[]> {
  const alvo = semAcentos(q.trim())
  if (alvo.length < 2) return []
  // % e _ são curingas no LIKE: escapam-se para valerem como texto.
  const padrao = `%${alvo.replace(/[\\%_]/g, (m) => `\\${m}`)}%`
  const linhas = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM companies
    WHERE "isActive" = TRUE
      AND translate(lower(name), ${COM}, ${SEM}) LIKE ${padrao}
    LIMIT ${limite}`
  return linhas.map((l) => l.id)
}
