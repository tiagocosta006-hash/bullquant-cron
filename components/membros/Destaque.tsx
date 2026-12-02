import { getTranslations } from "next-intl/server"
import { Lock, PieChart, Play, FileText } from "lucide-react"
import { Link } from "@/i18n/routing"
import { capaDe, type ConteudoCompleto, type ConteudoTapado } from "@/lib/membros/dados"

/**
 * O destaque no topo da área de membros: o conteúdo mais recente, em grande.
 * Fundo sempre escuro (como num serviço de streaming), nos dois temas.
 */
export async function Destaque({
  c,
  locale,
  logo,
}: {
  c: ConteudoTapado | ConteudoCompleto
  locale: string
  logo?: string | null
}) {
  const t = await getTranslations("membros")
  const media = c.tipo === "VIDEO" || c.tipo === "PODCAST"
  const imagem = capaDe(c, "sd")
  const membro = "corpo" in c
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(c.publicadoEm))

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-slate-950 text-white shadow-xl shadow-black/20" aria-labelledby="destaque-titulo">
      {/* Imagem à direita, a desvanecer para o escuro */}
      <div className={`absolute inset-y-0 right-0 -z-10 w-full ${imagem ? "sm:w-[68%]" : ""}`}>
        {imagem ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imagem} alt="" className="size-full object-cover opacity-70 sm:opacity-100" />
        ) : !media && c.ticker ? (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-slate-800 to-primary/50">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="size-28 rounded-3xl bg-white object-contain p-3 opacity-90 shadow-2xl sm:size-36" />
            )}
          </div>
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-950">
            <Lock className="size-14 text-white/25" aria-hidden="true" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/10 sm:via-slate-950/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
      </div>

      <div className="flex min-h-[300px] max-w-xl flex-col justify-end gap-3 p-6 sm:min-h-[360px] sm:p-10">
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white/90 backdrop-blur">
          {media ? <Play className="size-3.5 fill-current" aria-hidden="true" /> : <FileText className="size-3.5" aria-hidden="true" />}
          {t("destaque.novo", { tipo: t(`tipos.${c.tipo}`) })}
        </p>
        <h2 id="destaque-titulo" className="text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">{c.titulo}</h2>
        <p className="line-clamp-3 text-sm text-white/75 sm:text-base">{c.resumo}</p>
        <p className="text-xs text-white/55">
          {data}
          {c.ticker && <> · {c.ticker}</>}
          {c.serie && <> · {c.serie.titulo}{c.episodio !== null && <> · {t("episodio", { n: c.episodio })}</>}</>}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          {membro ? (
            <Link
              href={`/membros/${c.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-white/85 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {media ? <Play className="size-4 fill-current" aria-hidden="true" /> : <FileText className="size-4" aria-hidden="true" />}
              {media ? t("destaque.ver") : t("destaque.ler")}
            </Link>
          ) : (
            <a
              href="#entrar"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-white/85 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Lock className="size-4" aria-hidden="true" />
              {t("destaque.desbloquear")}
            </a>
          )}
          <Link
            href="/membros/carteira"
            className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <PieChart className="size-4" aria-hidden="true" />
            {t("destaque.carteira")}
          </Link>
        </div>
      </div>
    </section>
  )
}
