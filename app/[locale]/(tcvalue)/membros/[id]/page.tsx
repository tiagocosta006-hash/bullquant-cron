import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"
import { ArrowLeft, ArrowRight, ExternalLink, FileDown, ListChecks, Lock, PenLine, SkipForward } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { lerConteudo, lerConteudos, logosDe } from "@/lib/membros/dados"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { ConteudoCard } from "@/components/membros/ConteudoCard"
import { TextoAnalise } from "@/components/membros/TextoAnalise"
import { Fila } from "@/components/membros/Fila"
import { MODULOS_QUIZ, QUIZ_CONTEUDO_ID } from "@/lib/membros/quizEbook"

type Params = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Params) {
  const { id } = await params
  const c = await lerConteudo(id, { membro: false })
  // Conteúdo de membros: fora do Google.
  return { title: c?.titulo ?? "TC Group", description: c?.resumo, robots: { index: false, follow: false } }
}

export const dynamic = "force-dynamic"

export default async function ConteudoPage({ params }: Params) {
  const [{ id }, user, locale, t] = await Promise.all([params, getUser(), getLocale(), getTranslations("membros")])
  const acesso = await acessoMembros(user)
  const c = await lerConteudo(id, acesso)
  if (!c) notFound()

  const completo = "corpo" in c ? c : null
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(c.publicadoEm))
  const media = c.tipo === "VIDEO" || c.tipo === "PODCAST"
  const voltar = c.serie
    ? `/membros/series/${c.serie.slug}`
    : `/membros/conteudos?tipo=${c.tipo === "VIDEO" ? "videos" : c.tipo === "PODCAST" ? "podcasts" : "analises"}`
  const rotuloVoltar = c.serie
    ? c.serie.titulo
    : t(c.tipo === "VIDEO" ? "videos.titulo" : c.tipo === "PODCAST" ? "podcasts.titulo" : "analises.titulo")

  // Na série: os episódios por ordem e o seguinte a este.
  const daSerie = c.serie ? await lerConteudos({ serieSlug: c.serie.slug, limite: 200 }, acesso) : []
  const pos = daSerie.findIndex((o) => o.id === c.id)
  const seguinte = pos >= 0 ? daSerie[pos + 1] : undefined

  // "Mais": primeiro da mesma série, depois da mesma empresa, depois o resto.
  const outros = (await lerConteudos({ limite: 60 }, acesso)).filter((o) => o.id !== c.id)
  const pontuar = (o: (typeof outros)[number]) => (c.serie && o.serie?.slug === c.serie.slug ? 2 : 0) + (c.ticker && o.ticker === c.ticker ? 1 : 0)
  const mais = [...outros].sort((a, b) => pontuar(b) - pontuar(a)).slice(0, 12)
  const logos = await logosDe([c.ticker, ...mais.map((o) => o.ticker)])

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={voltar} className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {rotuloVoltar}
        </Link>
        {acesso.admin && (
          <Link
            href={{ pathname: "/admin/membros", query: { editar: c.id } }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent/60"
          >
            <PenLine className="size-4" aria-hidden="true" />
            {t("admin.editar")}
          </Link>
        )}
      </div>

      <article className="mx-auto max-w-4xl space-y-6">
        {media &&
          (completo?.youtubeId ? (
            <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-xl shadow-black/20">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${completo.youtubeId}?rel=0&modestbranding=1`}
                title={c.titulo}
                className="size-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : completo?.audioUrl ? (
            <div className="rounded-2xl border border-border bg-card p-4">
              <audio controls preload="none" src={completo.audioUrl} className="w-full">
                <a href={completo.audioUrl}>{t("ouvir")}</a>
              </audio>
            </div>
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-white/60">
              <Lock className="size-10" aria-hidden="true" />
              <span className="sr-only">{t("fechadoCurto")}</span>
            </div>
          ))}

        <header className="space-y-3">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            {t(`tipos.${c.tipo}`)}
            {c.serie && (
              <Link href={`/membros/series/${c.serie.slug}`} className="text-muted-foreground hover:text-foreground">
                · {c.serie.titulo}
                {c.episodio !== null && <> · {t("episodio", { n: c.episodio })}</>}
              </Link>
            )}
          </p>
          <h1 className="text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">{c.titulo}</h1>
          <p className="text-base text-muted-foreground">{c.resumo}</p>
          <p className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <time dateTime={c.publicadoEm}>{data}</time>
            {c.ticker && (
              <Link href={`/stock/${c.ticker}`} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 font-mono text-xs font-semibold text-foreground hover:border-primary/50">
                {logos[c.ticker] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logos[c.ticker]!} alt="" className="size-4 rounded-sm bg-white object-contain" />
                )}
                {c.ticker}
                <span className="font-sans font-normal text-muted-foreground">{t("verEmpresa")}</span>
              </Link>
            )}
          </p>
        </header>

        {completo ? (
          <>
            {seguinte && (
              <Link
                href={`/membros/${seguinte.id}`}
                className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 transition-colors hover:border-primary/60"
              >
                <SkipForward className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-primary">{t("proximoEpisodio")}</span>
                  <span className="block truncate font-semibold">{seguinte.titulo}</span>
                </span>
              </Link>
            )}
            {completo.temFicheiro && (
              <a
                href={`/api/membros/ficheiro/${c.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileDown className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t("ficheiro.titulo")}</span>
                  <span className="block text-sm text-muted-foreground">{t("ficheiro.texto")}</span>
                </span>
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
            )}
            {c.id === QUIZ_CONTEUDO_ID && (
              <Link
                href="/membros/quiz"
                className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 transition-colors hover:border-primary/60"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <ListChecks className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t("quiz.cta")}</span>
                  <span className="block text-sm text-muted-foreground">{t("quiz.ctaTexto", { n: MODULOS_QUIZ.length })}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </Link>
            )}
            {completo.corpo && (
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
                <TextoAnalise md={completo.corpo} />
              </div>
            )}
          </>
        ) : null}

        {/* Quem não é membro vê sempre o convite — também por baixo de um vídeo público. */}
        {!acesso.membro && <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso={`/membros/${c.id}`} />}

        <p className="border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">{t("aviso")}</p>
      </article>

      {mais.length > 0 && (
        <Fila titulo={t("filas.mais")}>
          {mais.map((o) => (
            <ConteudoCard key={o.id} c={o} locale={locale} logo={o.ticker ? logos[o.ticker] : null} />
          ))}
        </Fila>
      )}
    </div>
  )
}
