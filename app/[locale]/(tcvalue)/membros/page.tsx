import { getLocale, getTranslations } from "next-intl/server"
import { ArrowRight, PieChart } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { capaDe, lerConteudos, lerSeries, logosDe } from "@/lib/membros/dados"
import { lerCarteira, taparCarteira } from "@/lib/carteira/dados"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { ConteudoCard } from "@/components/membros/ConteudoCard"
import { Destaque } from "@/components/membros/Destaque"
import { Fila } from "@/components/membros/Fila"
import { SerieCard } from "@/components/membros/SerieCard"

export async function generateMetadata() {
  const t = await getTranslations("membros")
  return { title: t("metaTitle"), description: t("metaDescription") }
}

// Depende de quem pede: nunca em cache partilhada.
export const dynamic = "force-dynamic"

/**
 * Início da área de membros, em estilo streaming:
 * destaque grande (o mais recente) → Novidades → uma fila por série →
 * Análises de empresas → Vídeos → a Carteira.
 */
export default async function MembrosPage({ searchParams }: { searchParams: Promise<{ bemvindo?: string }> }) {
  const [user, locale, t, { bemvindo }] = await Promise.all([getUser(), getLocale(), getTranslations("membros"), searchParams])
  const acesso = await acessoMembros(user)
  const [todos, series, carteira] = await Promise.all([lerConteudos({ limite: 300 }, acesso), lerSeries(), lerCarteira()])
  const logos = await logosDe(todos.map((c) => c.ticker))
  const tapada = taparCarteira(carteira)
  const dataCurta = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

  const destaque = todos[0]
  const novidades = todos.slice(0, 12)
  // Episódios de cada série, pela ordem da série (Ep. 0, 1, 2…).
  const porSerie = series.map((s) => {
    const eps = todos
      .filter((c) => c.serie?.slug === s.slug)
      .sort((a, b) => (a.episodio ?? 999) - (b.episodio ?? 999) || a.publicadoEm.localeCompare(b.publicadoEm))
    return { s, eps, capa: s.capaUrl ?? (eps[0] ? capaDe(eps[0], "sd") : null) }
  })
  const podcasts = todos.filter((c) => c.tipo === "PODCAST")
  const doCanal = todos.filter((c) => c.publico)
  const documentos = todos.filter((c) => c.tipo === "ANALISE" || c.tipo === "DOSSIE")
  const videos = todos.filter((c) => c.tipo === "VIDEO")
  const card = (c: (typeof todos)[number]) => <ConteudoCard key={c.id} c={c} locale={locale} logo={c.ticker ? logos[c.ticker] : null} />

  return (
    <div className="space-y-8">
      <h1 className="sr-only">{t("title")}</h1>

      {bemvindo && acesso.membro && (
        <div role="status" className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/20 via-primary/5 to-transparent p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-bold">{t("bemvindo.titulo")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("bemvindo.texto")}</p>
          </div>
          <a href="https://discord.gg/S92cDV2UrU" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-950 hover:bg-white/85">
            {t("bemvindo.discord")}
          </a>
        </div>
      )}

      {destaque ? (
        <Destaque c={destaque} locale={locale} logo={destaque.ticker ? logos[destaque.ticker] : null} />
      ) : (
        <p className="rounded-2xl border border-dashed border-border px-5 py-12 text-center text-sm text-muted-foreground">{t("vazio")}</p>
      )}

      {!acesso.membro && <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso="/membros" />}

      {novidades.length > 1 && <Fila titulo={t("filas.novidades")}>{novidades.map(card)}</Fila>}

      {doCanal.length > 0 && (
        <Fila titulo={t("filas.canal")} acao={<VerTodos href="https://www.youtube.com/@TiagoCostaValue" texto={t("abrirCanal")} />}>
          {doCanal.slice(0, 15).map(card)}
        </Fila>
      )}

      {porSerie.length > 0 && (
        <Fila titulo={t("filas.series")}>
          {porSerie.map(({ s, eps, capa }) => (
            <SerieCard key={s.id} s={s} capa={capa} episodios={eps.length} />
          ))}
        </Fila>
      )}

      {podcasts.length > 0 && (
        <Fila titulo={t("filas.podcasts")} acao={<VerTodos href="/membros/podcasts" texto={t("verTodos")} />}>
          {podcasts.slice(0, 15).map(card)}
        </Fila>
      )}

      {documentos.length > 0 && (
        <Fila titulo={t("filas.analises")} acao={<VerTodos href="/membros/analises" texto={t("verTodos")} />}>
          {documentos.slice(0, 15).map(card)}
        </Fila>
      )}

      {porSerie
        .filter(({ eps }) => eps.length > 0)
        .map(({ s, eps }) => (
          <Fila key={s.id} titulo={s.titulo} acao={<VerTodos href={`/membros/series/${s.slug}`} texto={t("verSerie")} />}>
            {eps.map(card)}
          </Fila>
        ))}

      {videos.length > 0 && (
        <Fila titulo={t("filas.videos")} acao={<VerTodos href="/membros/videos" texto={t("verTodos")} />}>
          {videos.slice(0, 15).map(card)}
        </Fila>
      )}

      <Link
        href="/membros/carteira"
        className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <PieChart className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{t("carteira.titulo")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("carteira.texto", {
              n: tapada.nPosicoes,
              data: tapada.atualizadaEm ? dataCurta.format(new Date(tapada.atualizadaEm)) : "—",
            })}
          </p>
        </div>
        <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>

      <p className="border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">{t("aviso")}</p>
    </div>
  )
}

function VerTodos({ href, texto }: { href: string; texto: string }) {
  const cls = "shrink-0 text-sm font-medium text-primary hover:underline"
  return href.startsWith("http") ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{texto}</a>
  ) : (
    <Link href={href} className={cls}>{texto}</Link>
  )
}
