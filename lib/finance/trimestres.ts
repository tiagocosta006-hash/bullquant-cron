/**
 * Trimestres que ainda servem para TTM e para o balanço "atual".
 *
 * As empresas estrangeiras que entregam 20-F (Ferrari, ASML, Novo Nordisk…)
 * publicam os trimestres em 6-K, sem XBRL: na SEC só há anuais. A FMP dava
 * trimestres para todas; desde que saímos dela, estas ficam sem nenhum — e as
 * rotas que liam as ações, a dívida e a caixa do último trimestre ficavam com
 * `null` (o modelo DCF da Ferrari não tinha nº de ações).
 *
 * Também há o caso de trimestres VELHOS (de antes de a empresa passar a 20-F,
 * ou da FMP): usá-los punha um balanço de há anos à frente do anual recente.
 *
 * Regra: os trimestres só contam se o mais recente não for anterior ao último
 * anual (10 dias de folga para fechos de 52/53 semanas). Senão devolve-se [] e
 * quem chama usa o último anual.
 */
const FOLGA_MS = 10 * 86_400_000

export function trimestresAtuais<T extends { periodEnd: Date }>(
  trimestres: T[],
  ultimoAnual: { periodEnd: Date } | null | undefined,
): T[] {
  if (trimestres.length === 0) return []
  if (!ultimoAnual) return trimestres
  return trimestres[0].periodEnd.getTime() >= ultimoAnual.periodEnd.getTime() - FOLGA_MS ? trimestres : []
}
