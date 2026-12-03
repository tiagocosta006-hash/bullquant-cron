import { getTranslations } from "next-intl/server"
import { FileText, Headphones, Lock, Play } from "lucide-react"
import { Link } from "@/i18n/routing"
import { capaDe, duracaoTexto, type ConteudoCompleto, type ConteudoTapado } from "@/lib/membros/dados"

/**
 * Capa de um conteúdo (estilo "poster" de streaming).
 *
 *  - Vídeo/podcast de membro: a capa própria ou a miniatura do YouTube.
 *  - Para quem não é membro: só a capa própria (se existir); a miniatura do
 *    YouTube nunca, porque o youtubeId não chega a este componente.
 *  - Análise/dossiê: o logo da empresa sobre fundo escuro, com o ticker.
 */
export async function ConteudoCard({
  c,
  locale,
  logo,
  layout = "fila",
}: {
  c: ConteudoTapado | ConteudoCompleto
  locale: string
  logo?: string | null
  layout?: "fila" | "grelha"
}) {
  const t = await getTranslations("membros")
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(c.publicadoEm))
  const fechado = !("corpo" in c)
  const capa = capaDe(c)
  const duracao = duracaoTexto(c.duracaoSeg)
  const media = c.tipo === "VIDEO" || c.tipo === "PODCAST"
  const IconeTipo = c.tipo === "PODCAST" ? Headphones : media ? Play : FileText

  return (
    <Link
      href={`/membros/${c.id}`}
      className={`group/card block shrink-0 snap-start rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        layout === "fila" ? "w-64 sm:w-72" : "w-full"
      }`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl border border-border/60 bg-muted shadow-sm transition-all duration-300 group-hover/card:scale-[1.03] group-hover/card:border-primary/50 group-hover/card:shadow-xl group-hover/card:shadow-black/30">
        {capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={capa} alt="" loading="lazy" className="size-full object-cover" />
        ) : !media && c.ticker ? (
          <div className="flex size-full items-center justify-center gap-3 bg-gradient-to-br from-slate-900 via-slate-800 to-primary/50 px-4">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" loading="lazy" className="size-14 rounded-xl bg-white object-contain p-1.5 shadow-lg" />
            )}
            <span className="font-mono text-2xl font-bold tracking-tight text-white">{c.ticker}</span>
          </div>
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-primary/40">
            {fechado ? <Lock className="size-7 text-white/70" aria-hidden="true" /> : <IconeTipo className="size-8 text-white/70" aria-hidden="true" />}
          </div>
        )}

        {/* Faixa de baixo: tipo, duração e cadeado */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-7 text-[11px] font-semibold uppercase tracking-wide text-white">
          <span className="inline-flex items-center gap-1">
            <IconeTipo className="size-3" aria-hidden="true" />
            {t(`tipos.${c.tipo}`)}
          </span>
          <span className="inline-flex items-center gap-1.5 normal-case">
            {duracao && <span className="rounded bg-black/60 px-1.5 py-0.5 tabular-nums">{duracao}</span>}
            {fechado && (
              <>
                <Lock className="size-3" aria-hidden="true" />
                <span className="sr-only">{t("fechadoCurto")}</span>
              </>
            )}
          </span>
        </div>

        {media && (
          <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover/card:opacity-100">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
              <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />
            </span>
          </span>
        )}
      </div>

      <div className="px-0.5 pt-2.5">
        {c.serie && (
          <p className="mb-0.5 truncate text-[11px] font-semibold uppercase tracking-wide text-primary">
            {c.serie.titulo}
            {c.episodio !== null && <> · {t("episodio", { n: c.episodio })}</>}
          </p>
        )}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover/card:text-primary">{c.titulo}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          <time dateTime={c.publicadoEm}>{data}</time>
          {c.ticker && <> · {c.ticker}</>}
        </p>
      </div>
    </Link>
  )
}
