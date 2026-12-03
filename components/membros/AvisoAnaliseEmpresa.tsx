import { getTranslations } from "next-intl/server"
import { ArrowRight, Clapperboard } from "lucide-react"
import { Link } from "@/i18n/routing"
import { lerConteudos } from "@/lib/membros/dados"

/**
 * Na página /stock/TICKER: "O Tiago tem N conteúdos sobre esta empresa".
 * Usa SEMPRE a forma tapada (título e data) — serve a todos da mesma maneira,
 * e quem não é membro vê a vista fechada ao clicar.
 */
export async function AvisoAnaliseEmpresa({ ticker }: { ticker: string }) {
  const itens = await lerConteudos({ ticker, limite: 20 }, { membro: false })
  if (itens.length === 0) return null
  const t = await getTranslations("membros.empresa")
  const ultimo = itens[0]

  return (
    <Link
      href={`/membros/${ultimo.id}`}
      className="group flex items-center gap-3 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-3 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring sm:px-5"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
        <Clapperboard className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t("titulo", { n: itens.length, ticker })}</span>
        <span className="block truncate text-xs text-muted-foreground">{t("ultimo", { titulo: ultimo.titulo })}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}
