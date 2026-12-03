import { getTranslations } from "next-intl/server"
import { ArrowLeft } from "lucide-react"
import { Link } from "@/i18n/routing"
import { prisma } from "@/lib/prisma"
import { MovimentoForm } from "@/components/carteira/MovimentoForm"

export async function generateMetadata() {
  const t = await getTranslations("carteiraAdmin")
  return { title: t("title"), robots: { index: false, follow: false } }
}

export const dynamic = "force-dynamic"

/** Só admins (ver admin/layout.tsx). Onde o Tiago regista cada movimento. */
export default async function AdminCarteiraPage() {
  const t = await getTranslations("carteiraAdmin")
  const posicoes = await prisma.carteiraPosicao.findMany({ orderBy: { peso: "desc" } })
  const empresas = await prisma.company.findMany({
    where: { ticker: { in: posicoes.map((p) => p.ticker) } },
    select: { ticker: true, logoUrl: true },
  })
  const logos = Object.fromEntries(empresas.map((e) => [e.ticker, e.logoUrl]))

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Link href="/membros/carteira" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("voltar")}
        </Link>
      </header>
      <MovimentoForm
        posicoes={posicoes.map((p) => ({ ticker: p.ticker, nome: p.nome, peso: p.peso.toNumber(), logoUrl: logos[p.ticker] ?? null }))}
        site={process.env.NEXT_PUBLIC_SITE_URL || "https://thebullvalue.com"}
        hoje={new Date().toISOString().slice(0, 10)}
      />
    </div>
  )
}
