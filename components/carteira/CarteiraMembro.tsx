import { getTranslations } from "next-intl/server"
import { Link } from "@/i18n/routing"
import { CompanyLogo } from "@/components/ui/CompanyLogo"
import { formatarPeso } from "@/lib/carteira/pesos"
import type { CarteiraCompleta } from "@/lib/carteira/dados"
import { MovimentoIcone, corMovimento } from "@/components/carteira/MovimentoIcone"

/** A carteira inteira — só chega aqui quem é membro (o servidor decide). */
export async function CarteiraMembro({ carteira, locale }: { carteira: CarteiraCompleta; locale: string }) {
  const t = await getTranslations("carteira")
  const maior = carteira.posicoes[0]?.peso ?? 1
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  const fmt = (d: string) => data.format(new Date(`${d}T00:00:00Z`))

  const setores = new Map<string, number>()
  for (const p of carteira.posicoes) {
    const chave = p.etf ? t("setores.etf") : (p.setor ?? t("setores.outros"))
    setores.set(chave, (setores.get(chave) ?? 0) + p.peso)
  }
  const porSetor = [...setores.entries()].sort((a, b) => b[1] - a[1])

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0 rounded-2xl border border-border bg-card">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold">{t("posicoes.titulo")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("posicoes.subtitulo")}</p>
        </div>
        <ol className="divide-y divide-border/60">
          {carteira.posicoes.map((p) => {
            const nome = (
              <>
                <span className="block truncate font-semibold">{p.nome}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {p.ticker}
                  {p.etf ? ` · ${t("posicoes.etf")}` : p.setor ? ` · ${p.setor}` : ""}
                </span>
              </>
            )
            return (
              <li key={p.ticker} className="flex items-center gap-3 px-5 py-3.5">
                <CompanyLogo src={p.logoUrl} alt={p.nome} fallback={p.ticker} size={36} />
                <div className="min-w-0 flex-1">
                  {p.temPagina ? (
                    <Link href={`/stock/${p.ticker}`} className="block rounded-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
                      {nome}
                    </Link>
                  ) : (
                    nome
                  )}
                  <div className="mt-1.5 h-1.5 w-full max-w-72 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (p.peso / maior) * 100)}%` }} />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-lg font-bold tabular-nums">{formatarPeso(p.peso, locale)}</span>
                  {p.desde && (
                    <span className="block text-xs text-muted-foreground">
                      {t("posicoes.desde")} {fmt(p.desde)}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">{t("setores.titulo")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("setores.subtitulo")}</p>
          <ul className="mt-4 space-y-3">
            {porSetor.map(([setor, peso]) => (
              <li key={setor}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate">{setor}</span>
                  <span className="font-semibold tabular-nums">{formatarPeso(peso, locale)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary/70" style={{ width: `${peso * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">{t("movimentos.titulo")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("movimentos.subtitulo")}</p>
          {carteira.movimentos.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("movimentos.vazio")}</p>
          ) : (
            <ol className="mt-4 space-y-5">
              {carteira.movimentos.map((m) => (
                <li key={m.id} className="flex gap-3">
                  <MovimentoIcone tipo={m.tipo} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className={`font-semibold ${corMovimento(m.tipo)}`}>{t(`movimentos.tipos.${m.tipo}`)}</span>
                      {m.ticker && <span className="font-semibold"> · {m.nome ?? m.ticker}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {fmt(m.feitoEm)}
                      {m.tipo === "ENTRADA" && m.pesoDepois != null && ` · ${t("movimentos.pesoEntrada", { depois: formatarPeso(m.pesoDepois, locale) })}`}
                      {m.tipo === "SAIDA" && m.pesoAntes != null && ` · ${t("movimentos.pesoSaida", { antes: formatarPeso(m.pesoAntes, locale) })}`}
                      {(m.tipo === "REFORCO" || m.tipo === "REDUCAO") && m.pesoAntes != null && m.pesoDepois != null &&
                        ` · ${formatarPeso(m.pesoAntes, locale)} → ${formatarPeso(m.pesoDepois, locale)}`}
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{m.porque}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
