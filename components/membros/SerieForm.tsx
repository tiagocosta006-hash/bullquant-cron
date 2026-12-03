"use client"

import { useActionState } from "react"
import { useTranslations } from "next-intl"
import { Loader2 } from "lucide-react"
import { guardarSerie, type EstadoSerie } from "@/app/[locale]/(app)/admin/membros/actions"

const campo =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"

/** Criar ou editar uma série (Mercado na Estrada, Lives…). */
export function SerieForm({
  editar,
}: {
  editar?: { id: string; titulo: string; descricao: string; capaUrl: string | null; ordem: number }
}) {
  const t = useTranslations("membrosAdmin.series")
  const tErros = useTranslations("membrosAdmin.erros")
  const [estado, acao, aGuardar] = useActionState<EstadoSerie, FormData>(guardarSerie, { ok: false })

  return (
    <form action={acao} className="space-y-3" key={editar?.id ?? "nova"}>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      <input name="titulo" required minLength={2} maxLength={80} defaultValue={editar?.titulo} placeholder={t("titulo")} className={campo} />
      <textarea name="descricao" required minLength={10} maxLength={400} rows={2} defaultValue={editar?.descricao} placeholder={t("descricao")} className={campo} />
      <div className="grid grid-cols-[1fr_80px] gap-2">
        <input name="capa" type="url" defaultValue={editar?.capaUrl ?? ""} placeholder={t("capa")} className={campo} />
        <input name="ordem" type="number" defaultValue={editar?.ordem ?? 0} aria-label={t("ordem")} title={t("ordem")} className={campo} />
      </div>
      {estado.erro && <p role="alert" className="text-xs text-destructive">{tErros(estado.erro)}</p>}
      {estado.ok && <p role="status" className="text-xs text-emerald-600 dark:text-emerald-300">{t("guardada")}</p>}
      <button type="submit" disabled={aGuardar} className="inline-flex items-center gap-2 rounded-lg border border-primary/40 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-60">
        {aGuardar && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        {editar ? t("guardar") : t("criar")}
      </button>
    </form>
  )
}
