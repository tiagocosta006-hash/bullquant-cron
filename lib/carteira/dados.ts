import { prisma } from "@/lib/prisma"
import type { CarteiraMovimentoTipo } from "@prisma/client"

/**
 * Leitura da Carteira do Tiago para a página.
 *
 * Há DUAS formas de sair daqui, e a tapada é construída no servidor: quem não
 * é membro recebe contagens, datas e o TIPO dos movimentos, nunca tickers,
 * nomes, pesos ou o texto do porquê. Desfocar com CSS não chegava — o HTML
 * levava os dados na mesma (ver o comentário de lib/api/acessoPro.ts).
 */

export type PosicaoCarteira = {
  ticker: string
  nome: string
  etf: boolean
  peso: number
  /** null nas posições que já vinham do ponto de partida: aí a data não é a da compra. */
  desde: string | null
  setor: string | null
  logoUrl: string | null
  /** Há página /stock/[ticker] para esta posição. */
  temPagina: boolean
}

export type MovimentoCarteira = {
  id: string
  tipo: CarteiraMovimentoTipo
  ticker: string | null
  nome: string | null
  pesoAntes: number | null
  pesoDepois: number | null
  porque: string
  feitoEm: string
}

export type CarteiraCompleta = {
  posicoes: PosicaoCarteira[]
  movimentos: MovimentoCarteira[]
  atualizadaEm: string | null
}

/** O que um não-membro pode saber. */
export type CarteiraTapada = {
  nPosicoes: number
  atualizadaEm: string | null
  /** Movimentos sem empresa, pesos nem porquê — só o tipo, a data e o tamanho do texto. */
  movimentos: { id: string; tipo: CarteiraMovimentoTipo; feitoEm: string; palavras: number }[]
  nMovimentosAno: number
}

const num = (d: { toNumber(): number } | null) => (d == null ? null : d.toNumber())
const dia = (d: Date) => d.toISOString().slice(0, 10)

export async function lerCarteira(): Promise<CarteiraCompleta> {
  const [posicoes, movimentos] = await Promise.all([
    prisma.carteiraPosicao.findMany({ orderBy: { peso: "desc" } }),
    prisma.carteiraMovimento.findMany({ orderBy: [{ feitoEm: "desc" }, { criadoEm: "desc" }], take: 50 }),
  ])
  const empresas = await prisma.company.findMany({
    where: { ticker: { in: posicoes.map((p) => p.ticker) } },
    select: { ticker: true, sector: true, logoUrl: true },
  })
  const porTicker = new Map(empresas.map((e) => [e.ticker, e]))
  const inicio = movimentos.find((m) => m.tipo === "INICIO")
  const diaInicio = inicio ? dia(inicio.feitoEm) : null

  const atualizadaEm = [...posicoes.map((p) => p.atualizadoEm), ...movimentos.map((m) => m.criadoEm)]
    .sort((a, b) => b.getTime() - a.getTime())[0]

  return {
    posicoes: posicoes.map((p) => {
      const e = porTicker.get(p.ticker)
      return {
        ticker: p.ticker,
        nome: p.nome,
        etf: p.tipo === "ETF",
        peso: p.peso.toNumber(),
        desde: dia(p.desde) === diaInicio ? null : dia(p.desde),
        setor: p.tipo === "ETF" ? null : (e?.sector ?? null),
        logoUrl: e?.logoUrl ?? null,
        temPagina: !!e,
      }
    }),
    movimentos: movimentos.map((m) => ({
      id: m.id,
      tipo: m.tipo,
      ticker: m.ticker,
      nome: m.nome,
      pesoAntes: num(m.pesoAntes),
      pesoDepois: num(m.pesoDepois),
      porque: m.porque,
      feitoEm: dia(m.feitoEm),
    })),
    atualizadaEm: atualizadaEm ? atualizadaEm.toISOString() : null,
  }
}

export function taparCarteira(c: CarteiraCompleta, agora = new Date()): CarteiraTapada {
  const ano = String(agora.getUTCFullYear())
  const reais = c.movimentos.filter((m) => m.tipo !== "INICIO")
  return {
    nPosicoes: c.posicoes.length,
    atualizadaEm: c.atualizadaEm,
    movimentos: c.movimentos.slice(0, 6).map((m) => ({
      id: m.id,
      tipo: m.tipo,
      feitoEm: m.feitoEm,
      palavras: m.tipo === "INICIO" ? 0 : m.porque.trim().split(/\s+/).filter(Boolean).length,
    })),
    nMovimentosAno: reais.filter((m) => m.feitoEm.startsWith(ano)).length,
  }
}
