"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getUser } from "@/lib/supabase/server"
import { isPulseAdmin } from "@/lib/pulse/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { capaValida, extrairYoutubeId, ficheiroValido } from "@/lib/membros/dados"
import { enviarWebhook } from "@/lib/carteira/discord"
import { mensagemConteudo, webhookMembros } from "@/lib/membros/discord"

/**
 * Publicar, editar e apagar conteúdos e séries da plataforma TCValue.
 * O AdminLayout fecha a página, mas cada Server Action é um endpoint próprio:
 * a verificação de admin repete-se aqui.
 */

export type EstadoConteudo = {
  ok: boolean
  /** Chave de membrosAdmin.erros.* */
  erro?: string
  /** Chave de membrosAdmin.estado.* */
  aviso?: "ok" | "editado" | "avisado" | "semWebhook" | "falhou"
  id?: string
}

const TIPOS = ["VIDEO", "PODCAST", "ANALISE", "DOSSIE"] as const
type Tipo = (typeof TIPOS)[number]

/** Canal do YouTube do Tiago (@TiagoCostaValue). */
const CANAL_ID = "UCific_vDlQ9xJJGmuxm630g"

/** Bucket PRIVADO do Supabase para os PDFs (ver /api/membros/ficheiro/[id]). */
const BUCKET = "membros"
const PDF_MAX = 25 * 1024 * 1024

async function eAdmin() {
  const user = await getUser()
  return !!user && isPulseAdmin(user.email)
}

const texto = (form: FormData, campo: string) => String(form.get(campo) ?? "").trim()

/** "7:41", "1:27:15" ou "8" (minutos) → segundos. */
function lerDuracao(v: string): number | null | "erro" {
  if (!v) return null
  if (/^\d+$/.test(v)) return Number(v) * 60
  const partes = v.split(":").map(Number)
  if (partes.some((n) => !Number.isFinite(n)) || partes.length < 2 || partes.length > 3) return "erro"
  return partes.reduce((s, n) => s * 60 + n, 0)
}

/** Guarda o PDF no bucket privado e devolve "storage:<caminho>". */
async function guardarPdf(ficheiro: File): Promise<string | "erro" | "semArmazenamento"> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return "semArmazenamento"
  if (ficheiro.type !== "application/pdf" || ficheiro.size > PDF_MAX) return "erro"
  const nome = ficheiro.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "documento.pdf"
  const caminho = `documentos/${randomUUID()}-${nome}`
  const { error } = await createAdminClient()
    .storage.from(BUCKET)
    .upload(caminho, Buffer.from(await ficheiro.arrayBuffer()), { contentType: "application/pdf", upsert: false })
  if (error) {
    console.error("[membros] upload do PDF falhou:", error.message)
    return "erro"
  }
  return `storage:${caminho}`
}

export async function guardarConteudo(_prev: EstadoConteudo, form: FormData): Promise<EstadoConteudo> {
  if (!(await eAdmin())) return { ok: false, erro: "geral" }

  const id = texto(form, "id") || null
  const tipo = texto(form, "tipo") as Tipo
  if (!TIPOS.includes(tipo)) return { ok: false, erro: "geral" }
  const titulo = texto(form, "titulo")
  const resumo = texto(form, "resumo")
  const corpo = texto(form, "corpo") || null
  const serieId = texto(form, "serieId") || null
  const episodioTexto = texto(form, "episodio")
  const tickerTexto = texto(form, "ticker").toUpperCase()
  const youtubeTexto = texto(form, "youtube")
  const audioTexto = texto(form, "audio")
  const capaTexto = texto(form, "capa")
  const ficheiroTexto = texto(form, "ficheiro")
  const pdf = form.get("pdf")
  const dataTexto = texto(form, "publicadoEm")
  const avisar = form.get("avisar") === "on"
  // Só vídeos/podcasts podem ser públicos (análises e dossiês são sempre do grupo).
  const publico = form.get("publico") === "on" && (tipo === "VIDEO" || tipo === "PODCAST")

  if (titulo.length < 4 || titulo.length > 160) return { ok: false, erro: "titulo" }
  if (resumo.length < 20 || resumo.length > 500) return { ok: false, erro: "resumo" }

  const youtubeId = youtubeTexto ? extrairYoutubeId(youtubeTexto) : null
  if (youtubeTexto && !youtubeId) return { ok: false, erro: "youtube" }
  const audioUrl = audioTexto ? ficheiroValido(audioTexto) : null
  if (audioTexto && !audioUrl) return { ok: false, erro: "audio" }
  const capaUrl = capaTexto ? capaValida(capaTexto) : null
  if (capaTexto && !capaUrl) return { ok: false, erro: "capa" }

  const duracao = lerDuracao(texto(form, "duracao"))
  if (duracao === "erro") return { ok: false, erro: "duracao" }
  const episodio = episodioTexto === "" ? null : Number(episodioTexto)
  if (episodio !== null && (!Number.isInteger(episodio) || episodio < 0 || episodio > 999)) return { ok: false, erro: "episodio" }

  if (serieId && !(await prisma.membroSerie.findUnique({ where: { id: serieId }, select: { id: true } }))) return { ok: false, erro: "geral" }

  let ticker: string | null = null
  if (tickerTexto) {
    const empresa = await prisma.company.findUnique({ where: { ticker: tickerTexto }, select: { ticker: true } })
    if (!empresa) return { ok: false, erro: "ticker" }
    ticker = empresa.ticker
  }

  // Ficheiro: um PDF carregado ganha a um link; ao editar sem nada novo, mantém-se o que estava.
  let ficheiroUrl: string | null | undefined = undefined
  if (pdf instanceof File && pdf.size > 0) {
    const r = await guardarPdf(pdf)
    if (r === "erro") return { ok: false, erro: "pdf" }
    if (r === "semArmazenamento") return { ok: false, erro: "semArmazenamento" }
    ficheiroUrl = r
  } else if (ficheiroTexto) {
    ficheiroUrl = ficheiroValido(ficheiroTexto)
    if (!ficheiroUrl) return { ok: false, erro: "ficheiro" }
  } else if (!id || form.get("tirarFicheiro") === "on") {
    ficheiroUrl = null
  }
  const ficheiroFinal =
    ficheiroUrl !== undefined ? ficheiroUrl : (await prisma.membroConteudo.findUnique({ where: { id: id! }, select: { ficheiroUrl: true } }))?.ficheiroUrl ?? null

  // O que cada tipo precisa.
  if (tipo === "VIDEO" && !youtubeId) return { ok: false, erro: "youtube" }
  if (tipo === "PODCAST" && !youtubeId && !audioUrl) return { ok: false, erro: "podcastSemMedia" }
  if (tipo === "ANALISE" && !corpo && !ficheiroFinal) return { ok: false, erro: "semConteudo" }
  if (tipo === "DOSSIE" && (!ficheiroFinal || !ticker)) return { ok: false, erro: "dossie" }

  // Data: hoje por omissão; uma data futura agenda (só aparece nesse dia).
  let publicadoEm = new Date()
  if (dataTexto) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataTexto)) return { ok: false, erro: "data" }
    const d = new Date(`${dataTexto}T08:00:00Z`)
    if (Number.isNaN(d.getTime())) return { ok: false, erro: "data" }
    if (dataTexto !== new Date().toISOString().slice(0, 10)) publicadoEm = d
  }

  const dados = {
    tipo,
    titulo,
    resumo,
    corpo,
    youtubeId,
    audioUrl,
    capaUrl,
    ticker,
    serieId,
    episodio,
    duracaoSeg: duracao,
    publico,
    ...(ficheiroUrl !== undefined ? { ficheiroUrl } : {}),
  }
  let gravado: { id: string; avisoPrivadoEm: Date | null }
  try {
    gravado = id
      ? await prisma.membroConteudo.update({ where: { id }, data: { ...dados, ...(dataTexto ? { publicadoEm } : {}) }, select: { id: true, avisoPrivadoEm: true } })
      : await prisma.membroConteudo.create({ data: { ...dados, publicadoEm }, select: { id: true, avisoPrivadoEm: true } })
  } catch (erro) {
    console.error("[membros] não foi possível gravar:", erro instanceof Error ? erro.message : erro)
    return { ok: false, erro: "geral" }
  }

  let aviso: EstadoConteudo["aviso"] = id ? "editado" : "ok"
  // Só avisa uma vez por conteúdo, e nunca de conteúdo agendado para o futuro.
  if (avisar && !gravado.avisoPrivadoEm && publicadoEm.getTime() <= Date.now() + 60_000) {
    const url = webhookMembros()
    if (!url) {
      aviso = "semWebhook"
    } else {
      const site = process.env.NEXT_PUBLIC_SITE_URL || "https://thebullvalue.com"
      const ok = await enviarWebhook(url, mensagemConteudo({ id: gravado.id, tipo, titulo, resumo, ticker }, { site, roleId: process.env.DISCORD_CARTEIRA_PRIVADO_ROLE_ID }))
      if (ok) await prisma.membroConteudo.update({ where: { id: gravado.id }, data: { avisoPrivadoEm: new Date() } })
      aviso = ok ? "avisado" : "falhou"
    }
  }

  revalidarTudo(ticker)
  return { ok: true, aviso, id: gravado.id }
}

export async function apagarConteudo(form: FormData): Promise<void> {
  if (!(await eAdmin())) return
  const id = texto(form, "id")
  if (!id) return
  const apagado = await prisma.membroConteudo.delete({ where: { id }, select: { ticker: true, ficheiroUrl: true } }).catch(() => null)
  // O PDF no bucket privado sai com o conteúdo (links externos ficam onde estão).
  if (apagado?.ficheiroUrl?.startsWith("storage:") && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await createAdminClient().storage.from(BUCKET).remove([apagado.ficheiroUrl.slice("storage:".length)]).catch(() => null)
  }
  revalidarTudo(apagado?.ticker ?? null)
}

// ── Canal do YouTube ────────────────────────────

export type EstadoCanal = { ok: boolean; novos?: number; erro?: string }

/**
 * Vai buscar ao feed público do canal os vídeos LONGOS que ainda não estão na
 * plataforma (os Shorts vêm com /shorts/ no link e ficam de fora) e cria-os
 * como públicos, sem série. O Tiago arruma-os depois (série, ticker) se quiser.
 * Sem aviso no Discord: são vídeos que toda a gente já pode ver.
 */
export async function sincronizarCanal(_prev: EstadoCanal, _form: FormData): Promise<EstadoCanal> {
  if (!(await eAdmin())) return { ok: false, erro: "geral" }
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CANAL_ID}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) }).catch(() => null)
  if (!r?.ok) return { ok: false, erro: "canal" }
  const xml = await r.text()
  const desescapar = (t: string) =>
    t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")

  const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e]) => ({
      id: e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1],
      link: e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "",
      titulo: desescapar(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim(),
      descricao: desescapar(e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? "").trim(),
      data: e.match(/<published>([^<]+)<\/published>/)?.[1],
    }))
    .filter((v): v is typeof v & { id: string; data: string } => !!v.id && !!v.data && !v.link.includes("/shorts/"))

  const existentes = new Set(
    (await prisma.membroConteudo.findMany({ where: { youtubeId: { in: videos.map((v) => v.id) } }, select: { youtubeId: true } })).map((c) => c.youtubeId),
  )
  let novos = 0
  for (const v of videos) {
    if (existentes.has(v.id)) continue
    // Primeiro parágrafo da descrição do YouTube; se for curto demais, uma frase neutra.
    const paragrafo = v.descricao.split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim() ?? ""
    const resumo = paragrafo.length >= 20 ? paragrafo.slice(0, 480) : "Vídeo publicado no canal do YouTube do Tiago Costa."
    await prisma.membroConteudo.create({
      data: { tipo: "VIDEO", titulo: v.titulo.slice(0, 160) || "Vídeo do canal", resumo, youtubeId: v.id, publico: true, publicadoEm: new Date(v.data) },
    })
    novos++
  }
  revalidarTudo(null)
  return { ok: true, novos }
}

// ── Séries ──────────────────────────────────────

export type EstadoSerie = { ok: boolean; erro?: string }

const slugDe = (titulo: string) =>
  titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)

export async function guardarSerie(_prev: EstadoSerie, form: FormData): Promise<EstadoSerie> {
  if (!(await eAdmin())) return { ok: false, erro: "geral" }
  const id = texto(form, "id") || null
  const titulo = texto(form, "titulo")
  const descricao = texto(form, "descricao")
  const capaTexto = texto(form, "capa")
  const ordem = Number(texto(form, "ordem") || "0")
  if (titulo.length < 2 || titulo.length > 80) return { ok: false, erro: "serieTitulo" }
  if (descricao.length < 10 || descricao.length > 400) return { ok: false, erro: "serieDescricao" }
  const capaUrl = capaTexto ? capaValida(capaTexto) : null
  if (capaTexto && !capaUrl) return { ok: false, erro: "capa" }
  if (!Number.isInteger(ordem)) return { ok: false, erro: "geral" }
  const slug = slugDe(titulo)
  if (!slug) return { ok: false, erro: "serieTitulo" }
  try {
    if (id) await prisma.membroSerie.update({ where: { id }, data: { titulo, descricao, capaUrl, ordem } })
    else await prisma.membroSerie.create({ data: { slug, titulo, descricao, capaUrl, ordem } })
  } catch (erro) {
    console.error("[membros] série não gravada:", erro instanceof Error ? erro.message : erro)
    return { ok: false, erro: "serieRepetida" }
  }
  revalidarTudo(null)
  return { ok: true }
}

export async function apagarSerie(form: FormData): Promise<void> {
  if (!(await eAdmin())) return
  const id = texto(form, "id")
  // Os episódios ficam (onDelete: SetNull): só deixam de pertencer à série.
  if (id) await prisma.membroSerie.delete({ where: { id } }).catch(() => null)
  revalidarTudo(null)
}

function revalidarTudo(ticker: string | null) {
  revalidatePath("/[locale]/membros", "layout")
  revalidatePath("/[locale]/admin/membros", "page")
  if (ticker) {
    revalidatePath(`/stock/${ticker}`)
    revalidatePath(`/en/stock/${ticker}`)
  }
}
