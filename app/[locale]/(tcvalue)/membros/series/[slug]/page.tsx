import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"
import { ArrowLeft, Lock, Play } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { capaDe, duracaoTexto, lerConteudos, lerSerie } from "@/lib/membros/dados"
import { MembrosFechado } from "@/components/membros/MembrosFechado"

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params) {
  const { slug } = await params
  const s = await lerSerie(slug)
  return { title: s?.titulo ?? "TC Value Group", description: s?.descricao, robots: { index: false, follow: false } }
}

export const dynamic = "force-dynamic"

/** Página de uma série: capa grande, descrição e os episódios por ordem. */
export default async function SeriePage({ params }: Params) {
  const [{ slug }, user, locale, t] = await Promise.all([params, getUser(), getLocale(), getTranslations("membros")])
  const serie = await lerSerie(slug)
  if (!serie) notFound()
  const acesso = await acessoMembros(user)
  const eps = await lerConteudos({ serieSlug: slug, limite: 200 }, acesso)
  if (eps.length === 0 && !acesso.admin) notFound()

  const capa = serie.capaUrl ?? (eps[0] ? capaDe(eps[0], "sd") : null)
  const primeiro = eps[0]
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" })

  return (
    <div className="space-y-8">
      <Link href="/membros" className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("voltarInicio")}
      </Link>

      <section className="relative isolate overflow-hidden rounded-2xl bg-slate-950 text-white shadow-xl shadow-black/20">
        <div className={`absolute inset-y-0 right-0 -z-10 w-full ${capa ? "sm:w-[68%]" : ""}`}>
          {capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={capa} alt="" className="size-full object-cover opacity-60 sm:opacity-100" />
          ) : (
            <div className="size-full bg-gradient-to-br from-primary/50 to-slate-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/10" />
        </div>
        <div className="flex min-h-[260px] max-w-xl flex-col justify-end gap-3 p-6 sm:min-h-[320px] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/70">{t("serie.rotulo")} · {t("serie.episodios", { n: eps.length })}</p>
          <h1 className="text-3xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">{serie.titulo}</h1>
          <p className="text-sm text-white/75 sm:text-base">{serie.descricao}</p>
          {primeiro && (
            <div className="mt-2">
              <Link
                href={acesso.membro ? `/membros/${primeiro.id}` : "#entrar"}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-white/85 active:scale-[0.98]"
              >
                {acesso.membro ? <Play className="size-4 fill-current" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
                {acesso.membro ? t("serie.comecar") : t("destaque.desbloquear")}
              </Link>
            </div>
          )}
        </div>
      </section>

      {!acesso.membro && <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso={`/membros/series/${slug}`} />}

      <section aria-labelledby="episodios" className="space-y-3">
        <h2 id="episodios" className="text-lg font-semibold">{t("serie.lista")}</h2>
        {eps.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">{t("vazio")}</p>
        ) : (
          <ol className="divide-y divide-border rounded-2xl border border-border bg-card">
            {eps.map((c, i) => {
              const img = capaDe(c)
              const duracao = duracaoTexto(c.duracaoSeg)
              return (
                <li key={c.id}>
                  <Link href={`/membros/${c.id}`} className="group flex items-center gap-4 p-3 transition-colors hover:bg-accent/50 sm:p-4">
                    <span className="hidden w-8 shrink-0 text-center text-2xl font-bold tabular-nums text-muted-foreground sm:block">
                      {c.episodio ?? i + 1}
                    </span>
                    <span className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-44">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
                          <Lock className="size-5 text-white/60" aria-hidden="true" />
                        </span>
                      )}
                      {duracao && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">{duracao}</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
                        {c.episodio !== null ? t("episodio", { n: c.episodio }) : t(`tipos.${c.tipo}`)}
                      </span>
                      <span className="mt-0.5 block font-semibold leading-snug group-hover:text-primary">{c.titulo}</span>
                      <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{c.resumo}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{data.format(new Date(c.publicadoEm))}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
