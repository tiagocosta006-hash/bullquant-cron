"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getUser } from "@/lib/supabase/server"
import { isPulseAdmin } from "@/lib/pulse/server"
import { aplicarMovimento, type TipoMovimento } from "@/lib/carteira/pesos"
import { enviarWebhook, mensagemPrivada, mensagemPublica, type MovimentoAviso } from "@/lib/carteira/discord"
import { gerarCartao } from "@/lib/carteira/cartao"

/**
 * Publica um movimento da Carteira do Tiago: grava, recalcula os pesos e
 * (se pedido) manda os avisos do Discord.
 *
 * O AdminLayout já fecha a página, mas uma Server Action é um endpoint HTTP
 * próprio — a verificação de admin repete-se aqui.
 *
 * Regra do aviso PÚBLICO: no máximo um por dia (hora de Lisboa). Dois ou três
 * movimentos no mesmo dia dariam três menções ao cargo, e o aviso deixava de
 * ser um acontecimento. O PRIVADO sai sempre.
 */

export type EstadoMovimento = {
  ok: boolean
  erro?: string
  /** Chaves de carteiraAdmin.estado.* — a UI traduz. */
  avisos?: string[]
}

const TIPOS: TipoMovimento[] = ["ENTRADA", "REFORCO", "REDUCAO", "SAIDA"]

function lerPercentagem(v: FormDataEntryValue | null): number {
  const n = Number(String(v ?? "").replace(",", ".").replace("%", "").trim())
  return Number.isFinite(n) ? n / 100 : NaN
}

/** Meia-noite de hoje em Lisboa, como instante UTC. */
function inicioDoDiaLisboa(agora = new Date()): Date {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora)
  const meiaNoiteUtc = new Date(`${partes}T00:00:00Z`)
  // Diferença entre Lisboa e UTC nesse dia (0 no inverno, 1h no verão).
  const lisboa = new Date(meiaNoiteUtc.toLocaleString("en-US", { timeZone: "Europe/Lisbon" }))
  const utc = new Date(meiaNoiteUtc.toLocaleString("en-US", { timeZone: "UTC" }))
  return new Date(meiaNoiteUtc.getTime() - (lisboa.getTime() - utc.getTime()))
}

export async function publicarMovimento(_prev: EstadoMovimento, form: FormData): Promise<EstadoMovimento> {
  const user = await getUser()
  if (!user || !isPulseAdmin(user.email)) return { ok: false, erro: "geral" }

  const tipo = String(form.get("tipo") ?? "") as TipoMovimento
  if (!TIPOS.includes(tipo)) return { ok: false, erro: "geral" }
  const ticker = String(form.get(tipo === "ENTRADA" ? "tickerNovo" : "ticker") ?? "").trim().toUpperCase()
  const nomeForm = String(form.get("nome") ?? "").trim()
  const porque = String(form.get("porque") ?? "").trim()
  const etf = form.get("etf") === "on"
  const avisar = form.get("avisar") === "on"
  const feitoEmTexto = String(form.get("feitoEm") ?? "")
  const feitoEm = new Date(`${feitoEmTexto}T00:00:00Z`)

  if (porque.length < 20) return { ok: false, erro: "porqueCurto" }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(feitoEmTexto) || Number.isNaN(feitoEm.getTime()) || feitoEm.getTime() > Date.now() + 86_400_000) {
    return { ok: false, erro: "data" }
  }

  const atuais = await prisma.carteiraPosicao.findMany()
  const empresa = ticker ? await prisma.company.findUnique({ where: { ticker }, select: { name: true, logoUrl: true } }) : null
  const nome = nomeForm || atuais.find((p) => p.ticker === ticker)?.nome || empresa?.name || ticker

  const r = aplicarMovimento(
    atuais.map((p) => ({ ticker: p.ticker, nome: p.nome, peso: p.peso.toNumber() })),
    { tipo, ticker, nome, pesoDepois: lerPercentagem(form.get("pesoDepois")) },
  )
  if (!r.ok) return { ok: false, erro: r.erro }

  let movimentoId: string
  try {
    movimentoId = await prisma.$transaction(async (tx) => {
      const ficam = new Set(r.posicoes.map((p) => p.ticker))
      await tx.carteiraPosicao.deleteMany({ where: { ticker: { notIn: [...ficam] } } })
      for (const p of r.posicoes) {
        await tx.carteiraPosicao.upsert({
          where: { ticker: p.ticker },
          update: { peso: p.peso, nome: p.nome },
          create: { ticker: p.ticker, nome: p.nome, peso: p.peso, tipo: etf ? "ETF" : "ACAO", desde: feitoEm },
        })
      }
      const m = await tx.carteiraMovimento.create({
        data: { tipo, ticker, nome, pesoAntes: r.pesoAntes, pesoDepois: r.pesoDepois, porque, feitoEm },
        select: { id: true },
      })
      return m.id
    })
  } catch (erro) {
    console.error("[carteira] não foi possível gravar o movimento:", erro instanceof Error ? erro.message : erro)
    return { ok: false, erro: "geral" }
  }

  const avisos: string[] = ["ok"]
  if (avisar) avisos.push(...(await mandarAvisos(movimentoId, { tipo, ticker, nome, pesoAntes: r.pesoAntes, pesoDepois: r.pesoDepois, porque, feitoEm, logoUrl: empresa?.logoUrl })))

  revalidatePath("/[locale]/membros/carteira", "page")
  revalidatePath("/[locale]/admin/carteira", "page")
  return { ok: true, avisos }
}

async function mandarAvisos(id: string, m: MovimentoAviso): Promise<string[]> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://thebullvalue.com"
  const privado = process.env.DISCORD_CARTEIRA_PRIVADO_WEBHOOK
  const publico = process.env.DISCORD_CARTEIRA_PUBLICO_WEBHOOK
  if (!privado && !publico) return ["semWebhook"]

  // O cartão é um extra: se não se conseguir gerar, o aviso sai na mesma, só com texto.
  const cartao = (dados: Parameters<typeof gerarCartao>[0]) =>
    gerarCartao(dados).catch((erro) => {
      console.warn("[carteira] cartão não gerado:", erro instanceof Error ? erro.message : erro)
      return undefined
    })

  const avisos: string[] = []
  if (privado) {
    const imagem = await cartao({ tapado: false, tipo: m.tipo, feitoEm: m.feitoEm, nome: m.nome, ticker: m.ticker, pesoAntes: m.pesoAntes, pesoDepois: m.pesoDepois, logo: m.logoUrl })
    const ok = await enviarWebhook(privado, mensagemPrivada(m, { site, roleId: process.env.DISCORD_CARTEIRA_PRIVADO_ROLE_ID }), imagem)
    if (ok) await prisma.carteiraMovimento.update({ where: { id }, data: { avisoPrivadoEm: new Date() } })
    avisos.push(ok ? "privado" : "falhou")
  }
  if (publico) {
    const jaSaiuHoje = await prisma.carteiraMovimento.count({ where: { avisoPublicoEm: { gte: inicioDoDiaLisboa() } } })
    if (jaSaiuHoje > 0) {
      avisos.push("limite")
    } else {
      const imagem = await cartao({ tapado: true, tipo: m.tipo, feitoEm: m.feitoEm })
      const ok = await enviarWebhook(publico, mensagemPublica(m, { site, roleId: process.env.DISCORD_CARTEIRA_PUBLICO_ROLE_ID }), imagem)
      if (ok) await prisma.carteiraMovimento.update({ where: { id }, data: { avisoPublicoEm: new Date() } })
      avisos.push(ok ? "publico" : "falhou")
    }
  }
  return avisos
}
