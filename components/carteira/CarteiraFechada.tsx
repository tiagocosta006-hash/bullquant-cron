import { getTranslations } from "next-intl/server"
import { Check, Lock } from "lucide-react"
import { Link } from "@/i18n/routing"
import { PLANOS, precoTexto } from "@/lib/planos"
import type { CarteiraTapada } from "@/lib/carteira/dados"
import { MovimentoIcone, corMovimento } from "@/components/carteira/MovimentoIcone"

/**
 * A carteira vista por quem não é membro.
 *
 * Mostra a FORMA da carteira — quantas posições há, quando mexeu, que tipo de
 * movimento foi e quanto escreveu sobre ele — e esconde o conteúdo. As linhas
 * desfocadas são marcadores inventados aqui: nenhum nome nem peso real chega
 * a este componente (recebe só `CarteiraTapada`).
 */

// Larguras fixas (e não aleatórias) para o HTML do servidor e do browser baterem certo.
const LARGURAS = ["w-40", "w-28", "w-36", "w-24", "w-44", "w-32", "w-28", "w-40", "w-24", "w-36", "w-32", "w-28"]
const BARRAS = [92, 84, 70, 63, 58, 58, 35, 33, 30, 8, 20, 15]

export async function CarteiraFechada({
  tapada,
  locale,
  sessao,
  soPro,
}: {
  tapada: CarteiraTapada
  locale: string
  sessao: boolean
  soPro: boolean
}) {
  const t = await getTranslations("carteira")
  const plano = PLANOS.comunidade
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  const fmt = (d: string) => data.format(new Date(`${d}T00:00:00Z`))
  const linhas = Math.max(tapada.nPosicoes, 6)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="relative min-w-0 overflow-hidden rounded-2xl border border-border bg-card" aria-labelledby="carteira-fechada">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold">{t("posicoes.titulo")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("posicoes.subtitulo")}</p>
        </div>

        {/* Marcadores, não dados. aria-hidden: para um leitor de ecrã é só ruído. */}
        <ol className="pointer-events-none select-none divide-y divide-border/60" aria-hidden="true">
          {Array.from({ length: linhas }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-5 py-3">
              <span className="size-9 shrink-0 rounded-lg border border-border/50 bg-muted" />
              <div className="min-w-0 flex-1 blur-[5px]">
                <span className={`block h-3.5 rounded bg-foreground/25 ${LARGURAS[i % LARGURAS.length]}`} />
                <span className="mt-1.5 block h-2.5 w-16 rounded bg-foreground/15" />
                <div className="mt-2 h-1.5 w-full max-w-72 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary/60" style={{ width: `${BARRAS[i % BARRAS.length]}%` }} />
                </div>
              </div>
              <span className="shrink-0 text-lg font-bold tabular-nums text-foreground/60 blur-[6px]">00,0 %</span>
            </li>
          ))}
        </ol>

        <div className="absolute inset-0 top-20 flex items-start justify-center bg-gradient-to-b from-card/30 via-card/80 to-card px-4 pt-6 sm:pt-12">
          <div className="w-full max-w-md rounded-2xl border border-primary/25 bg-card/95 p-6 text-center shadow-xl shadow-black/10 backdrop-blur">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
              <Lock className="size-5" aria-hidden="true" />
            </span>
            <h3 id="carteira-fechada" className="mt-4 text-xl font-bold tracking-tight">{t("tapada.titulo")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {soPro ? t("tapada.soPro") : t("tapada.texto", { n: tapada.nPosicoes })}
            </p>
            <ul className="mx-auto mt-4 max-w-xs space-y-2 text-left text-sm">
              {(["b1", "b2", "b3", "b4"] as const).map((k) => (
                <li key={k} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{t(`tapada.${k}`)}</span>
                </li>
              ))}
            </ul>
            {/* Dentro da plataforma TCValue: entrar no grupo sem passar pelos preços da BullValue. */}
            <Link
              href={sessao ? "/membros#entrar" : { pathname: "/register", query: { plano: "comunidade", destino: "membros" } }}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Lock className="size-4" aria-hidden="true" />
              {t("tapada.cta")}
            </Link>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("tapada.preco", { preco: precoTexto(plano.preco, locale), dias: plano.diasGratis ?? 0 })}
            </p>
            {!sessao && (
              <Link
                href={{ pathname: "/login", query: { redirect: "/membros/carteira" } }}
                className="mt-3 inline-block rounded-sm text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t("tapada.entrar")}
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("movimentos.titulo")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("movimentos.subtitulo")}</p>
        {tapada.movimentos.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">{t("movimentos.vazio")}</p>
        ) : (
          <ol className="mt-4 space-y-5">
            {tapada.movimentos.map((m) => (
              <li key={m.id} className="flex gap-3">
                <MovimentoIcone tipo={m.tipo} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className={`font-semibold ${corMovimento(m.tipo)}`}>{t(`movimentos.tipos.${m.tipo}`)}</span>
                    {m.tipo !== "INICIO" && (
                      <span aria-hidden="true" className="ml-2 inline-block h-3 w-20 rounded bg-foreground/25 align-middle blur-[4px]" />
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{fmt(m.feitoEm)}</p>
                  {m.tipo !== "INICIO" && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-2 py-1 text-xs text-muted-foreground">
                      <Lock className="size-3" aria-hidden="true" />
                      {m.palavras > 0 ? t("movimentos.porqueTapado", { n: m.palavras }) : t("movimentos.porqueTapadoSem")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
