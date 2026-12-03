/**
 * Contas da Carteira do Tiago — só pesos, sem preços nem quantidades.
 *
 * Um movimento mexe no peso de UMA posição. As outras não foram tocadas na
 * corretora, por isso mantêm o tamanho RELATIVO entre si: escalam todas pelo
 * mesmo fator até a soma voltar a dar 100%. Ex.: se a Meta passa de 15% para
 * 20%, as restantes (que valiam 85%) passam a valer 80% — cada uma encolhe
 * 80/85.
 *
 * Funções puras, sem Prisma: testáveis e usadas tanto pela ação do servidor
 * como pela pré-visualização no formulário.
 */

export type TipoMovimento = "ENTRADA" | "REFORCO" | "REDUCAO" | "SAIDA"

export type PosicaoPeso = { ticker: string; nome: string; peso: number }

export type MovimentoPeso = {
  tipo: TipoMovimento
  ticker: string
  nome: string
  /** Peso final da posição, em fração (0.2 = 20%). Ignorado na SAIDA (é 0). */
  pesoDepois: number
}

export type ResultadoMovimento =
  | { ok: true; pesoAntes: number; pesoDepois: number; posicoes: PosicaoPeso[] }
  | { ok: false; erro: "tickerEmFalta" | "jaExiste" | "naoExiste" | "pesoInvalido" | "naoSobe" | "naoDesce" | "ultimaPosicao" }

/** 6 casas, como na base de dados (Decimal(8,6)). */
const arred = (n: number) => Math.round(n * 1e6) / 1e6

export function aplicarMovimento(atuais: PosicaoPeso[], mov: MovimentoPeso): ResultadoMovimento {
  const ticker = mov.ticker.trim().toUpperCase()
  if (!ticker) return { ok: false, erro: "tickerEmFalta" }

  const existente = atuais.find((p) => p.ticker === ticker)
  const pesoAntes = existente?.peso ?? 0
  const pesoDepois = mov.tipo === "SAIDA" ? 0 : mov.pesoDepois

  if (mov.tipo === "ENTRADA" && existente) return { ok: false, erro: "jaExiste" }
  if (mov.tipo !== "ENTRADA" && !existente) return { ok: false, erro: "naoExiste" }
  if (mov.tipo !== "SAIDA" && !(pesoDepois > 0 && pesoDepois < 1)) return { ok: false, erro: "pesoInvalido" }
  if (mov.tipo === "REFORCO" && pesoDepois <= pesoAntes) return { ok: false, erro: "naoSobe" }
  if (mov.tipo === "REDUCAO" && pesoDepois >= pesoAntes) return { ok: false, erro: "naoDesce" }

  const outras = atuais.filter((p) => p.ticker !== ticker)
  const somaOutras = outras.reduce((s, p) => s + p.peso, 0)
  // Vender a última posição deixava a carteira vazia e a divisão abaixo por zero.
  if (somaOutras <= 0) return { ok: false, erro: "ultimaPosicao" }

  const fator = (1 - pesoDepois) / somaOutras
  const novas: PosicaoPeso[] = outras.map((p) => ({ ...p, peso: arred(p.peso * fator) }))
  if (pesoDepois > 0) novas.push({ ticker, nome: mov.nome.trim() || existente?.nome || ticker, peso: arred(pesoDepois) })

  // O arredondamento a 6 casas pode deixar a soma a 0,999999 ou 1,000001:
  // a diferença vai para a maior posição, onde é invisível.
  novas.sort((a, b) => b.peso - a.peso)
  const resto = arred(1 - novas.reduce((s, p) => s + p.peso, 0))
  if (resto !== 0) novas[0] = { ...novas[0], peso: arred(novas[0].peso + resto) }

  return { ok: true, pesoAntes: arred(pesoAntes), pesoDepois: arred(pesoDepois), posicoes: novas }
}

/** "18,2 %" — uma casa chega para pesos e evita falsa precisão. */
export function formatarPeso(fracao: number, locale = "pt"): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "pt-PT", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(fracao)
}
