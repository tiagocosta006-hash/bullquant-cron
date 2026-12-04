"use client"

import { useMemo, useSyncExternalStore } from "react"
import { useTranslations } from "next-intl"
import { CheckCircle2 } from "lucide-react"

/**
 * Progresso do quiz no browser do membro (localStorage). É só conveniência
 * — marcar os módulos já feitos —, por isso tudo funciona sem ele.
 */
const CHAVE = "tcv-quiz-ebook"
type Resultados = Record<string, { certas: number; total: number }>

const EVENTO = "tcv-quiz-ebook"

function lerTexto(): string {
  try {
    return localStorage.getItem(CHAVE) ?? "{}"
  } catch {
    return "{}"
  }
}

function ler(texto = lerTexto()): Resultados {
  try {
    return JSON.parse(texto) as Resultados
  } catch {
    return {}
  }
}

function subscrever(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener(EVENTO, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(EVENTO, cb)
  }
}

export function guardarResultado(slug: string, certas: number, total: number) {
  try {
    const r = ler()
    if (!r[slug] || certas >= r[slug]!.certas) r[slug] = { certas, total }
    localStorage.setItem(CHAVE, JSON.stringify(r))
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    /* sem armazenamento: o quiz funciona na mesma */
  }
}

function useResultados(): Resultados {
  const texto = useSyncExternalStore(subscrever, lerTexto, () => "{}")
  return useMemo(() => ler(texto), [texto])
}

/** Marca "8/10 feito" num cartão de módulo. */
export function MarcaModulo({ slug }: { slug: string }) {
  const t = useTranslations("membros.quiz")
  const r = useResultados()[slug]
  if (!r) return null
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${r.certas === r.total ? "text-emerald-400" : "text-muted-foreground"}`}>
      <CheckCircle2 className="size-3.5" aria-hidden="true" />
      {t("feito", { certas: r.certas, total: r.total })}
    </span>
  )
}

/** "3 de 11 módulos feitos". */
export function ResumoProgresso({ slugs }: { slugs: string[] }) {
  const t = useTranslations("membros.quiz")
  const r = useResultados()
  const feitos = slugs.filter((s) => r[s]).length
  return (
    <p className="text-sm text-muted-foreground">
      {t("progresso", { feitos, total: slugs.length })}
    </p>
  )
}
