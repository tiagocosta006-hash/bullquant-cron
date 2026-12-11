/**
 * Cotações da CNBC (o serviço público que o site deles usa): sem chave.
 *
 * Só serve de reserva para quando a Finnhub fica para trás. Medido a 2026-12-10:
 * nas ADR de balcão (OTC), como DASTY e HESAY, a Finnhub gratuita devolvia o fecho
 * da véspera durante o dia seguinte inteiro; a CNBC tinha o fecho do próprio dia.
 *
 * ── Armadilhas medidas a 2026-12-10 ───────────────────────────────────────
 * 1. Vários símbolos num pedido, separados por "|". Classes com ponto (BRK.B) funcionam.
 * 2. Números como texto ("131.44", "-3.15%"); símbolo desconhecido vem com `code: 1`.
 * 3. `last_time` em ISO com fuso de Nova Iorque ("2026-12-10T16:00:00.000-0500").
 */

const URL_BASE = "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol"

/** Até aqui os símbolos vão num só pedido. */
const LOTE = 20

export type CotacaoCnbc = {
  ticker: string
  price: number
  change: number | null
  changePercentage: number | null
  previousClose: number | null
  open: number | null
  dayHigh: number | null
  dayLow: number | null
  /** Segundos Unix do último negócio. */
  timestamp: number
}

type LinhaCnbc = {
  symbol?: string
  code?: number
  last?: string | null
  change?: string | null
  change_pct?: string | null
  previous_day_closing?: string | null
  open?: string | null
  high?: string | null
  low?: string | null
  last_time?: string | null
}

function num(v: string | null | undefined): number | null {
  if (v == null) return null
  const n = Number(String(v).replace(/[,%+]/g, ""))
  return Number.isFinite(n) ? n : null
}

/** Converte uma linha da CNBC; null se não tiver preço ou hora válidos. */
export function lerLinhaCnbc(q: LinhaCnbc): CotacaoCnbc | null {
  const ticker = (q.symbol ?? "").toUpperCase()
  const price = num(q.last)
  const quando = q.last_time ? Date.parse(q.last_time) : NaN
  if (!ticker || q.code !== 0 || price === null || price <= 0 || !Number.isFinite(quando)) return null
  return {
    ticker,
    price,
    change: num(q.change),
    changePercentage: num(q.change_pct),
    previousClose: num(q.previous_day_closing),
    open: num(q.open),
    dayHigh: num(q.high),
    dayLow: num(q.low),
    timestamp: Math.floor(quando / 1000),
  }
}

/** Cotações por ticker (maiúsculas). Falhas de rede dão um mapa vazio. */
export async function cotacoesCnbc(tickers: string[], revalidate: number): Promise<Map<string, CotacaoCnbc>> {
  const out = new Map<string, CotacaoCnbc>()
  const unicos = [...new Set(tickers.map((t) => t.trim().toUpperCase()).filter(Boolean))]
  const blocos: string[][] = []
  for (let i = 0; i < unicos.length; i += LOTE) blocos.push(unicos.slice(i, i + LOTE))

  await Promise.all(
    blocos.map(async (bloco) => {
      const url = new URL(URL_BASE)
      url.searchParams.set("symbols", bloco.join("|"))
      url.searchParams.set("requestMethod", "itv")
      url.searchParams.set("noform", "1")
      url.searchParams.set("partnerId", "2")
      url.searchParams.set("fund", "1")
      url.searchParams.set("exthrs", "1")
      url.searchParams.set("output", "json")
      try {
        const resp = await fetch(url, {
          headers: { accept: "application/json", "User-Agent": "Mozilla/5.0" },
          next: { revalidate, tags: ["cnbc"] },
          signal: AbortSignal.timeout(10_000),
        })
        if (!resp.ok) {
          console.error(`[cnbc] quote → HTTP ${resp.status}`)
          return
        }
        const corpo = (await resp.json()) as {
          FormattedQuoteResult?: { FormattedQuote?: LinhaCnbc | LinhaCnbc[] }
        }
        const linhas = corpo.FormattedQuoteResult?.FormattedQuote
        for (const q of Array.isArray(linhas) ? linhas : linhas ? [linhas] : []) {
          const c = lerLinhaCnbc(q)
          if (c) out.set(c.ticker, c)
        }
      } catch (erro) {
        console.error("[cnbc] quote:", erro instanceof Error ? erro.message : String(erro))
      }
    }),
  )
  return out
}
