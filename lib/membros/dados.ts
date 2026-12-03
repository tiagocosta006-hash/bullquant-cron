import { prisma } from "@/lib/prisma"
import type { MembroConteudoTipo } from "@prisma/client"

/**
 * Conteúdos da área de membros (TC Group).
 *
 * Duas formas, como na carteira:
 *  - `ConteudoCompleto`: tudo, incluindo o ID do vídeo NÃO LISTADO, o texto e o
 *    ficheiro. Só se lê com `lerConteudos(..., { membro: true })`.
 *  - `ConteudoTapado`: título, resumo, data, tipo e empresa. É o que a vista
 *    fechada e a página da empresa mostram.
 *
 * A separação é feita AQUI, no servidor: o componente da vista fechada nunca
 * recebe o `youtubeId` — se recebesse, bastava abrir o HTML para ver o vídeo.
 *
 * Exceção: conteúdo `publico` (ex.: vídeo público do canal) chega completo a
 * toda a gente — mas o ficheiro (PDF) desse conteúdo continua só para membros.
 */

type Filtro = {
  tipo?: MembroConteudoTipo | MembroConteudoTipo[]
  ticker?: string
  serieSlug?: string
  limite?: number
}

export type ConteudoTapado = {
  id: string
  tipo: MembroConteudoTipo
  titulo: string
  resumo: string
  ticker: string | null
  serie: { slug: string; titulo: string } | null
  episodio: number | null
  duracaoSeg: number | null
  /** Capa própria (https). Pública por natureza: é a "montra" do conteúdo. */
  capaUrl: string | null
  /** Já é público (vídeo público do canal): toda a gente o vê. */
  publico: boolean
  publicadoEm: string
}

export type ConteudoCompleto = ConteudoTapado & {
  corpo: string | null
  youtubeId: string | null
  audioUrl: string | null
  /** Só diz SE há ficheiro; o endereço real nunca sai do servidor (ver /api/membros/ficheiro/[id]). */
  temFicheiro: boolean
}

const TAPADO = {
  id: true,
  tipo: true,
  titulo: true,
  resumo: true,
  ticker: true,
  episodio: true,
  duracaoSeg: true,
  capaUrl: true,
  publico: true,
  publicadoEm: true,
  serie: { select: { slug: true, titulo: true } },
} as const
/** Lê-se sempre tudo; o que cada pessoa pode ver decide-se em `formatar`, ainda no servidor. */
const COMPLETO = { ...TAPADO, corpo: true, youtubeId: true, audioUrl: true, ficheiroUrl: true } as const

type Linha = {
  publicadoEm: Date
  publico: boolean
  corpo: string | null
  youtubeId: string | null
  audioUrl: string | null
  ficheiroUrl: string | null
}

/**
 * Corta o que a pessoa não pode ver. Membro → tudo (o PDF só como sim/não).
 * Não membro → conteúdo público completo (sem PDF), o resto tapado.
 */
function formatar<T extends Linha>(c: T, membro: boolean): ConteudoTapado | ConteudoCompleto {
  const { corpo, youtubeId, audioUrl, ficheiroUrl, ...base } = c
  const comum = { ...base, publicadoEm: c.publicadoEm.toISOString() }
  if (membro) return { ...comum, corpo, youtubeId, audioUrl, temFicheiro: !!ficheiroUrl } as unknown as ConteudoCompleto
  if (c.publico) return { ...comum, corpo, youtubeId, audioUrl, temFicheiro: false } as unknown as ConteudoCompleto
  return comum as unknown as ConteudoTapado
}

export async function lerConteudos(
  filtro: Filtro,
  acesso: { membro: true },
): Promise<ConteudoCompleto[]>
export async function lerConteudos(
  filtro: Filtro,
  acesso: { membro: boolean },
): Promise<ConteudoTapado[]>
export async function lerConteudos(
  filtro: Filtro,
  acesso: { membro: boolean },
): Promise<ConteudoTapado[] | ConteudoCompleto[]> {
  const linhas = await prisma.membroConteudo
    .findMany({
      where: {
        tipo: Array.isArray(filtro.tipo) ? { in: filtro.tipo } : filtro.tipo,
        ticker: filtro.ticker,
        serie: filtro.serieSlug ? { slug: filtro.serieSlug } : undefined,
        publicadoEm: { lte: new Date() },
      },
      // Dentro de uma série, pela ordem dos episódios; no resto, o mais recente primeiro.
      orderBy: filtro.serieSlug ? [{ episodio: "asc" }, { publicadoEm: "asc" }] : { publicadoEm: "desc" },
      take: filtro.limite ?? 100,
      select: COMPLETO,
    })
    .catch((erro) => {
      console.error("[membros] leitura falhou:", erro instanceof Error ? erro.message : erro)
      return []
    })
  return linhas.map((l) => formatar(l, acesso.membro)) as ConteudoTapado[] | ConteudoCompleto[]
}

export async function lerConteudo(id: string, acesso: { membro: boolean; admin?: boolean }): Promise<ConteudoTapado | ConteudoCompleto | null> {
  const c = await prisma.membroConteudo
    .findUnique({ where: { id }, select: COMPLETO })
    .catch(() => null)
  // Agendado (data futura) só existe para admins — nem pelo link direto.
  if (!c || (c.publicadoEm > new Date() && !acesso.admin)) return null
  return formatar(c, acesso.membro)
}

/** Aceita o ID (11 caracteres) ou qualquer link do YouTube (watch, youtu.be, shorts, embed). */
export function extrairYoutubeId(texto: string): string | null {
  const t = texto.trim()
  if (/^[\w-]{11}$/.test(t)) return t
  try {
    const u = new URL(t)
    const host = u.hostname.replace(/^www\.|^m\./, "")
    if (host === "youtu.be") return u.pathname.slice(1, 12).match(/^[\w-]{11}$/)?.[0] ?? null
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v")
      if (v && /^[\w-]{11}$/.test(v)) return v
      return u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] ?? null
    }
  } catch {
    return null
  }
  return null
}

/** Só links https (o ficheiro abre noutro separador; nada de javascript: nem http:). */
export function ficheiroValido(texto: string): string | null {
  try {
    const u = new URL(texto.trim())
    return u.protocol === "https:" ? u.toString() : null
  } catch {
    return null
  }
}

/**
 * Capa: https, ou uma imagem servida pelo próprio site ("/membros/…"), como as
 * capas do ebook em public/. Nunca "//…" (seria outro domínio).
 */
export function capaValida(texto: string): string | null {
  const t = texto.trim()
  if (/^\/[^/\\]/.test(t) && !/\s/.test(t)) return t
  return ficheiroValido(t)
}

/** Logos das empresas das análises (capas das filas). Ticker → URL ou null. */
export async function logosDe(tickers: (string | null)[]): Promise<Record<string, string | null>> {
  const lista = [...new Set(tickers.filter((t): t is string => !!t))]
  if (!lista.length) return {}
  const empresas = await prisma.company
    .findMany({ where: { ticker: { in: lista } }, select: { ticker: true, logoUrl: true, name: true } })
    .catch(() => [])
  return Object.fromEntries(empresas.map((e) => [e.ticker, e.logoUrl]))
}

export type SerieResumo = { id: string; slug: string; titulo: string; descricao: string; capaUrl: string | null; ordem: number }

/** Séries por ordem, só com as que já têm algum episódio publicado. */
export async function lerSeries(): Promise<SerieResumo[]> {
  return prisma.membroSerie
    .findMany({
      where: { conteudos: { some: { publicadoEm: { lte: new Date() } } } },
      orderBy: [{ ordem: "asc" }, { titulo: "asc" }],
      select: { id: true, slug: true, titulo: true, descricao: true, capaUrl: true, ordem: true },
    })
    .catch(() => [])
}

export async function lerSerie(slug: string): Promise<SerieResumo | null> {
  return prisma.membroSerie
    .findUnique({ where: { slug }, select: { id: true, slug: true, titulo: true, descricao: true, capaUrl: true, ordem: true } })
    .catch(() => null)
}

/** Capa de um conteúdo: a própria, senão a miniatura do YouTube (só na forma completa). */
export function capaDe(c: ConteudoTapado | ConteudoCompleto, tamanho: "mq" | "sd" = "mq"): string | null {
  if (c.capaUrl) return c.capaUrl
  const yt = "youtubeId" in c ? c.youtubeId : null
  return yt ? `https://i.ytimg.com/vi/${yt}/${tamanho}default.jpg` : null
}

/** "7 min", "1 h 27 min". */
export function duracaoTexto(seg: number | null): string | null {
  if (!seg) return null
  const min = Math.round(seg / 60)
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${Math.max(min, 1)} min`
}
