import { getTranslations } from "next-intl/server"
import { Layers } from "lucide-react"
import { Link } from "@/i18n/routing"
import type { SerieResumo } from "@/lib/membros/dados"

/** Capa de uma série (abre a página da série, com os episódios por ordem). */
export async function SerieCard({ s, capa, episodios }: { s: SerieResumo; capa: string | null; episodios: number }) {
  const t = await getTranslations("membros")
  return (
    <Link
      href={`/membros/series/${s.slug}`}
      className="group/card block w-64 shrink-0 snap-start rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-72"
    >
      <div className="relative aspect-video overflow-hidden rounded-xl border border-border/60 bg-muted shadow-sm transition-all duration-300 group-hover/card:scale-[1.03] group-hover/card:border-primary/50 group-hover/card:shadow-xl group-hover/card:shadow-black/30">
        {capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={capa} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="size-full bg-gradient-to-br from-primary/60 via-slate-900 to-slate-950" />
        )}
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/30 to-transparent p-3">
          <p className="text-base font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">{s.titulo}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-white/75">
            <Layers className="size-3" aria-hidden="true" />
            {t("serie.episodios", { n: episodios })}
          </p>
        </div>
      </div>
    </Link>
  )
}
