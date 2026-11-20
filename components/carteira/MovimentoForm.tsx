"use client"

import { useActionState, useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { publicarMovimento, type EstadoMovimento } from "@/app/[locale]/(app)/admin/carteira/actions"
import { aplicarMovimento, formatarPeso, type TipoMovimento } from "@/lib/carteira/pesos"
import { mensagemPrivada, mensagemPublica } from "@/lib/carteira/discord"
import { DiscordPreview } from "@/components/carteira/DiscordPreview"

type Posicao = { ticker: string; nome: string; peso: number; logoUrl: string | null }

const TIPOS: TipoMovimento[] = ["REFORCO", "REDUCAO", "ENTRADA", "SAIDA"]
const campo =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"

export function MovimentoForm({ posicoes, site, hoje }: { posicoes: Posicao[]; site: string; hoje: string }) {
  const t = useTranslations("carteiraAdmin")
  const tc = useTranslations("carteira")
  const locale = useLocale()
  const [estado, acao, aPublicar] = useActionState<EstadoMovimento, FormData>(publicarMovimento, { ok: false })

  const [tipo, setTipo] = useState<TipoMovimento>("REFORCO")
  const [ticker, setTicker] = useState(posicoes[0]?.ticker ?? "")
  const [tickerNovo, setTickerNovo] = useState("")
  const [nome, setNome] = useState("")
  const [peso, setPeso] = useState("")
  const [porque, setPorque] = useState("")
  const [feitoEm, setFeitoEm] = useState(hoje)

  const alvo = tipo === "ENTRADA" ? tickerNovo.trim().toUpperCase() : ticker
  const atual = posicoes.find((p) => p.ticker === alvo)
  const pesoNum = Number(peso.replace(",", ".")) / 100

  const resultado = useMemo(
    () =>
      alvo && (tipo === "SAIDA" || peso)
        ? aplicarMovimento(posicoes, { tipo, ticker: alvo, nome: nome || atual?.nome || alvo, pesoDepois: pesoNum })
        : null,
    [alvo, tipo, peso, pesoNum, nome, atual, posicoes],
  )

  const aviso = resultado?.ok
    ? {
        tipo,
        ticker: alvo,
        nome: nome || atual?.nome || alvo,
        pesoAntes: resultado.pesoAntes,
        pesoDepois: resultado.pesoDepois,
        porque: porque || "…",
        feitoEm: new Date(`${feitoEm || hoje}T12:00:00Z`),
        logoUrl: atual?.logoUrl,
      }
    : null

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      <form action={acao} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5 text-sm font-medium">
            <span>{t("tipo")}</span>
            <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimento)} className={campo}>
              {TIPOS.map((k) => (
                <option key={k} value={k}>{tc(`movimentos.tipos.${k}`)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>{t("feitoEm")}</span>
            <input type="date" name="feitoEm" value={feitoEm} max={hoje} onChange={(e) => setFeitoEm(e.target.value)} className={campo} required />
          </label>
        </div>

        {tipo === "ENTRADA" ? (
          <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3">
            <label className="space-y-1.5 text-sm font-medium">
              <span>{t("novaEmpresa")}</span>
              <input name="tickerNovo" value={tickerNovo} onChange={(e) => setTickerNovo(e.target.value)} className={`${campo} uppercase`} placeholder="RACE" required />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              <span>{t("nome")}</span>
              <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} className={campo} placeholder="Ferrari" />
            </label>
            <label className="col-span-2 flex items-center gap-2 text-sm">
              <input type="checkbox" name="etf" className="size-4 accent-[var(--primary)]" />
              <span>{tc("posicoes.etf")}</span>
            </label>
          </div>
        ) : (
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{t("empresa")}</span>
            <select name="ticker" value={ticker} onChange={(e) => setTicker(e.target.value)} className={campo}>
              {posicoes.map((p) => (
                <option key={p.ticker} value={p.ticker}>
                  {p.nome} ({p.ticker}) · {formatarPeso(p.peso, locale)}
                </option>
              ))}
            </select>
          </label>
        )}

        {tipo !== "SAIDA" && (
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{t("pesoDepois")}</span>
            <input
              name="pesoDepois"
              inputMode="decimal"
              value={peso}
              onChange={(e) => setPeso(e.target.value)}
              className={campo}
              placeholder={atual ? String((atual.peso * 100).toFixed(1)).replace(".", ",") : "5,0"}
              required
            />
            {atual && <span className="block text-xs font-normal text-muted-foreground">{t("pesoAtual", { peso: formatarPeso(atual.peso, locale) })}</span>}
          </label>
        )}

        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t("porque")}</span>
          <textarea name="porque" value={porque} onChange={(e) => setPorque(e.target.value)} rows={7} className={campo} required minLength={20} />
          <span className="block text-xs font-normal text-muted-foreground">{t("porqueAjuda")}</span>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="avisar" defaultChecked className="size-4 accent-[var(--primary)]" />
          <span>{t("enviarAvisos")}</span>
        </label>

        {resultado && !resultado.ok && (
          <p role="alert" className="rounded-lg border border-bear/30 bg-bear/5 px-3 py-2 text-sm text-bear">{t(`erros.${resultado.erro}`)}</p>
        )}
        {estado.erro && <p role="alert" className="rounded-lg border border-bear/30 bg-bear/5 px-3 py-2 text-sm text-bear">{t(`erros.${estado.erro}`)}</p>}
        {estado.ok && estado.avisos && (
          <ul role="status" className="space-y-1 rounded-lg border border-bull/30 bg-bull/5 px-3 py-2 text-sm">
            {estado.avisos.map((a) => <li key={a}>{t(`estado.${a}`)}</li>)}
          </ul>
        )}

        <button
          type="submit"
          disabled={aPublicar || !resultado?.ok || porque.trim().length < 20}
          className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {aPublicar ? t("aPublicar") : t("publicar")}
        </button>
      </form>

      <div className="min-w-0 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">{t("preVisualizacao")}</h2>
          {aviso ? (
            <div className="mt-4 grid gap-4 2xl:grid-cols-2">
              <DiscordPreview
                canal={t("canalPublico")}
                mensagem={mensagemPublica(aviso, { site, roleId: "alertas" })}
                cargo="Alertas da carteira"
                cartao={`/api/carteira/cartao?${new URLSearchParams({ versao: "publico", tipo, data: feitoEm || hoje })}`}
              />
              <DiscordPreview
                canal={t("canalPrivado")}
                mensagem={mensagemPrivada(aviso, { site })}
                cartao={`/api/carteira/cartao?${new URLSearchParams({ versao: "privado", tipo, data: feitoEm || hoje, ticker: aviso.ticker, nome: aviso.nome, antes: String(aviso.pesoAntes), depois: String(aviso.pesoDepois) })}`}
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("semAlteracoes")}</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">{resultado?.ok ? t("comoFica") : t("atual")}</h2>
          <ul className="mt-3 divide-y divide-border/60 text-sm">
            {(resultado?.ok ? resultado.posicoes : posicoes).map((p) => {
              const antes = posicoes.find((x) => x.ticker === p.ticker)?.peso ?? 0
              const mudou = resultado?.ok && Math.abs(antes - p.peso) >= 0.0005
              return (
                <li key={p.ticker} className="flex items-center justify-between gap-3 py-1.5">
                  <span className={p.ticker === alvo ? "font-semibold text-primary" : ""}>{p.nome} <span className="text-muted-foreground">({p.ticker})</span></span>
                  <span className="tabular-nums">
                    {mudou && <span className="mr-2 text-muted-foreground line-through">{formatarPeso(antes, locale)}</span>}
                    {formatarPeso(p.peso, locale)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
