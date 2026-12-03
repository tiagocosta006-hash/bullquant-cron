"use client"

import { useActionState, useState } from "react"
import { useTranslations } from "next-intl"
import { FileText, FolderOpen, Headphones, Loader2, PlaySquare } from "lucide-react"
import { Link } from "@/i18n/routing"
import { guardarConteudo, type EstadoConteudo } from "@/app/[locale]/(app)/admin/membros/actions"

type Tipo = "VIDEO" | "PODCAST" | "ANALISE" | "DOSSIE"

export type ConteudoEditavel = {
  id: string
  tipo: Tipo
  titulo: string
  resumo: string
  corpo: string | null
  youtubeId: string | null
  audioUrl: string | null
  capaUrl: string | null
  ficheiroUrl: string | null
  ticker: string | null
  serieId: string | null
  episodio: number | null
  duracaoSeg: number | null
  publicadoEm: string
  avisado: boolean
  publico: boolean
}

const campo =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"

const ICONES = { VIDEO: PlaySquare, PODCAST: Headphones, ANALISE: FileText, DOSSIE: FolderOpen } as const

const duracaoParaTexto = (s: number | null) => {
  if (!s) return ""
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`
}

/** Formulário para publicar ou editar um conteúdo da plataforma TCValue. */
export function ConteudoForm({
  editar,
  series,
  hoje,
}: {
  editar?: ConteudoEditavel
  series: { id: string; titulo: string }[]
  hoje: string
}) {
  const t = useTranslations("membrosAdmin")
  const [estado, acao, aGuardar] = useActionState<EstadoConteudo, FormData>(guardarConteudo, { ok: false })
  const [tipo, setTipo] = useState<Tipo>(editar?.tipo ?? "VIDEO")
  const media = tipo === "VIDEO" || tipo === "PODCAST"
  const ficheiroAtual = editar?.ficheiroUrl ?? null

  return (
    <form action={acao} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" key={editar?.id ?? "novo"}>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      <input type="hidden" name="tipo" value={tipo} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("campos.tipo")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["VIDEO", "PODCAST", "ANALISE", "DOSSIE"] as const).map((v) => {
            const Icone = ICONES[v]
            return (
              <button
                key={v}
                type="button"
                onClick={() => setTipo(v)}
                aria-pressed={tipo === v}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                  tipo === v ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent/60"
                }`}
              >
                <Icone className="size-4" aria-hidden="true" />
                {t(`tipos.${v}`)}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t(`ajudaTipo.${tipo}`)}</p>
      </fieldset>

      <Campo label={t("campos.titulo")} ajuda={t("ajuda.titulo")}>
        <input name="titulo" required minLength={4} maxLength={160} defaultValue={editar?.titulo} className={campo} />
      </Campo>

      <Campo label={t("campos.resumo")} ajuda={t("ajuda.resumo")}>
        <textarea name="resumo" required minLength={20} maxLength={500} rows={2} defaultValue={editar?.resumo} className={campo} />
      </Campo>

      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <Campo label={t("campos.serie")} ajuda={t("ajuda.serie")}>
          <select name="serieId" defaultValue={editar?.serieId ?? ""} className={campo}>
            <option value="">{t("semSerie")}</option>
            {series.map((s) => (
              <option key={s.id} value={s.id}>{s.titulo}</option>
            ))}
          </select>
        </Campo>
        <Campo label={t("campos.episodio")} ajuda={t("ajuda.episodio")}>
          <input name="episodio" type="number" min={0} max={999} defaultValue={editar?.episodio ?? ""} className={campo} />
        </Campo>
      </div>

      {media && (
        <>
          <Campo label={tipo === "VIDEO" ? t("campos.youtube") : t("campos.youtubeOpcional")} ajuda={t("ajuda.youtube")}>
            <input
              name="youtube"
              required={tipo === "VIDEO"}
              defaultValue={editar?.youtubeId ? `https://youtu.be/${editar.youtubeId}` : ""}
              placeholder="https://youtu.be/…"
              className={campo}
            />
          </Campo>
          {tipo === "PODCAST" && (
            <Campo label={t("campos.audio")} ajuda={t("ajuda.audio")}>
              <input name="audio" type="url" defaultValue={editar?.audioUrl ?? ""} placeholder="https://…/episodio.mp3" className={campo} />
            </Campo>
          )}
          <Campo label={t("campos.duracao")} ajuda={t("ajuda.duracao")}>
            <input name="duracao" defaultValue={duracaoParaTexto(editar?.duracaoSeg ?? null)} placeholder="7:41" className={`${campo} max-w-40 tabular-nums`} />
          </Campo>
        </>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo label={tipo === "DOSSIE" ? t("campos.tickerObrigatorio") : t("campos.ticker")} ajuda={t("ajuda.ticker")}>
          <input name="ticker" maxLength={10} required={tipo === "DOSSIE"} defaultValue={editar?.ticker ?? ""} placeholder="MSCI" className={`${campo} font-mono uppercase`} />
        </Campo>
        <Campo label={t("campos.data")} ajuda={t("ajuda.data")}>
          <input type="date" name="publicadoEm" defaultValue={editar ? editar.publicadoEm.slice(0, 10) : hoje} className={campo} />
        </Campo>
      </div>

      {(tipo === "ANALISE" || tipo === "DOSSIE") && (
        <fieldset className="space-y-3 rounded-xl border border-dashed border-border p-4">
          <legend className="px-1 text-sm font-medium">{tipo === "DOSSIE" ? t("campos.pdfObrigatorio") : t("campos.pdf")}</legend>
          {ficheiroAtual && (
            <p className="text-xs text-muted-foreground">
              {t("ficheiroAtual")}{" "}
              <a href={`/api/membros/ficheiro/${editar!.id}`} className="font-medium text-primary underline" target="_blank" rel="noopener noreferrer">
                {t("abrir")}
              </a>
            </p>
          )}
          <input name="pdf" type="file" accept="application/pdf" className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary" />
          <p className="text-xs text-muted-foreground">{t("ajuda.pdf")}</p>
          <input name="ficheiro" type="url" placeholder={t("ajuda.ficheiroLink")} className={campo} />
          {ficheiroAtual && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" name="tirarFicheiro" className="size-3.5" />
              {t("tirarFicheiro")}
            </label>
          )}
        </fieldset>
      )}

      {tipo !== "DOSSIE" && (
        <Campo label={tipo === "ANALISE" ? t("campos.corpo") : t("campos.corpoOpcional")} ajuda={t("ajuda.corpo")}>
          <textarea name="corpo" rows={tipo === "ANALISE" ? 14 : 4} defaultValue={editar?.corpo ?? ""} className={`${campo} font-mono text-[13px] leading-relaxed`} />
        </Campo>
      )}

      <Campo label={t("campos.capa")} ajuda={t("ajuda.capa")}>
        <input name="capa" type="url" defaultValue={editar?.capaUrl ?? ""} placeholder="https://…" className={campo} />
      </Campo>

      {media && (
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="publico" defaultChecked={editar?.publico ?? false} className="mt-0.5 size-4 accent-[var(--primary)]" />
          <span>
            <span className="font-medium">{t("campos.publico")}</span>
            <span className="block text-xs text-muted-foreground">{t("ajuda.publico")}</span>
          </span>
        </label>
      )}

      {!editar?.avisado && (
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="avisar" defaultChecked={!editar} className="mt-0.5 size-4 accent-[var(--primary)]" />
          <span>
            <span className="font-medium">{t("campos.avisar")}</span>
            <span className="block text-xs text-muted-foreground">{t("ajuda.avisar")}</span>
          </span>
        </label>
      )}

      {estado.erro && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t(`erros.${estado.erro}`)}
        </p>
      )}
      {estado.ok && (
        <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          {t(`estado.${estado.aviso ?? "ok"}`)}{" "}
          {estado.id && (
            <Link href={`/membros/${estado.id}`} className="font-semibold underline">
              {t("verPublicado")}
            </Link>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={aGuardar}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60"
        >
          {aGuardar && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {editar ? t("guardar") : t("publicar")}
        </button>
        {editar && (
          <Link href="/admin/membros" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            {t("cancelar")}
          </Link>
        )}
      </div>
    </form>
  )
}

function Campo({ label, ajuda, children }: { label: string; ajuda?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {ajuda && <span className="block text-xs text-muted-foreground">{ajuda}</span>}
    </label>
  )
}
