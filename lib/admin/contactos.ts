import { prisma } from "@/lib/prisma"

/** Caminhos da página do MIC tal como o Pulse os grava. */
const CAMINHOS_MIC = ["/mic", "/en/mic", "/pt/mic"]

export type FiltroOrigem = "mic" | "todas"

export function lerFiltro(v: unknown): FiltroOrigem {
  return v === "todas" ? "todas" : "mic"
}

/** Contactos de marketing (só admins — quem chama já verificou). */
export async function lerContactos(origem: FiltroOrigem, limite?: number) {
  return prisma.marketingContact.findMany({
    where: origem === "mic" ? { source: "mic" } : {},
    orderBy: { createdAt: "desc" },
    take: limite,
    select: { email: true, source: true, createdAt: true, confirmedAt: true, unsubscribedAt: true },
  })
}

export async function contarContactos(origem: FiltroOrigem) {
  const where = origem === "mic" ? { source: "mic" } : {}
  const [total, sairam, ativos] = await Promise.all([
    prisma.marketingContact.count({ where }),
    prisma.marketingContact.count({ where: { ...where, unsubscribedAt: { not: null } } }),
    prisma.marketingContact.count({ where: { ...where, unsubscribedAt: null, confirmedAt: { not: null } } }),
  ])
  return { total, sairam, ativos }
}

/** Pessoas (sessões distintas) que abriram o /mic: hoje, 7 e 30 dias, e por dia nos últimos 14. */
export async function visitasMic() {
  const [resumo, porDia] = await Promise.all([
    prisma.$queryRaw<Array<{ hoje: bigint; d7: bigint; d30: bigint }>>`
      SELECT
        count(DISTINCT "sessionId") FILTER (WHERE "createdAt" >= date_trunc('day', now())) AS hoje,
        count(DISTINCT "sessionId") FILTER (WHERE "createdAt" >= now() - interval '7 days') AS d7,
        count(DISTINCT "sessionId") AS d30
      FROM pulse_events
      WHERE type = 'pageview' AND path = ANY(${CAMINHOS_MIC}) AND "createdAt" >= now() - interval '30 days'`,
    prisma.$queryRaw<Array<{ dia: Date; pessoas: bigint }>>`
      SELECT date_trunc('day', "createdAt") AS dia, count(DISTINCT "sessionId") AS pessoas
      FROM pulse_events
      WHERE type = 'pageview' AND path = ANY(${CAMINHOS_MIC}) AND "createdAt" >= now() - interval '14 days'
      GROUP BY 1 ORDER BY 1`,
  ])
  const r = resumo[0]
  return {
    hoje: Number(r?.hoje ?? 0), d7: Number(r?.d7 ?? 0), d30: Number(r?.d30 ?? 0),
    porDia: porDia.map((d) => ({ dia: d.dia, pessoas: Number(d.pessoas) })),
  }
}
