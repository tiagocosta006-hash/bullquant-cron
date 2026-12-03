"use client"

import { useActionState } from "react"
import { useTranslations } from "next-intl"
import { Loader2, MonitorPlay } from "lucide-react"
import { sincronizarCanal, type EstadoCanal } from "@/app/[locale]/(app)/admin/membros/actions"

/** Botão "trazer os vídeos novos do canal" (só vídeos longos; os Shorts ficam de fora). */
export function SincronizarCanal() {
  const t = useTranslations("membrosAdmin.canal")
  const [estado, acao, aCorrer] = useActionState<EstadoCanal, FormData>(sincronizarCanal, { ok: false })
  return (
    <form action={acao} className="space-y-2">
      <button
        type="submit"
        disabled={aCorrer}
        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:bg-accent/60 disabled:opacity-60"
      >
        {aCorrer ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <MonitorPlay className="size-4 text-red-500" aria-hidden="true" />}
        {t("botao")}
      </button>
      {estado.ok && <p role="status" className="text-xs text-muted-foreground">{t("resultado", { n: estado.novos ?? 0 })}</p>}
      {estado.erro && <p role="alert" className="text-xs text-destructive">{t("erro")}</p>}
    </form>
  )
}
