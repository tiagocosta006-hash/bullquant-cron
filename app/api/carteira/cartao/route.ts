import { getUser } from "@/lib/supabase/server"
import { isPulseAdmin } from "@/lib/pulse/server"
import { prisma } from "@/lib/prisma"
import { gerarCartao } from "@/lib/carteira/cartao"
import type { TipoMovimento } from "@/lib/carteira/pesos"

/**
 * Pré-visualização do cartão dos avisos, para o formulário em /admin/carteira.
 *
 * Só para admins: a versão completa mostra empresa e pesos que ainda nem foram
 * publicados. No Discord o cartão nunca vem daqui — vai anexado ao webhook.
 */
const TIPOS: TipoMovimento[] = ["ENTRADA", "REFORCO", "REDUCAO", "SAIDA"]

export async function GET(request: Request) {
  const user = await getUser()
  if (!user || !isPulseAdmin(user.email)) return new Response("Not found", { status: 404 })

  const q = new URL(request.url).searchParams
  const tipo = q.get("tipo") as TipoMovimento
  if (!TIPOS.includes(tipo)) return new Response("tipo inválido", { status: 400 })
  const feitoEm = new Date(`${q.get("data") ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`)

  let png: Buffer
  if (q.get("versao") === "publico") {
    png = await gerarCartao({ tapado: true, tipo, feitoEm })
  } else {
    const ticker = (q.get("ticker") ?? "").toUpperCase()
    const empresa = ticker ? await prisma.company.findUnique({ where: { ticker }, select: { logoUrl: true } }) : null
    png = await gerarCartao({
      tapado: false,
      tipo,
      feitoEm,
      ticker,
      nome: q.get("nome") || ticker,
      pesoAntes: Number(q.get("antes") ?? 0),
      pesoDepois: Number(q.get("depois") ?? 0),
      logo: empresa?.logoUrl,
    })
  }
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } })
}
