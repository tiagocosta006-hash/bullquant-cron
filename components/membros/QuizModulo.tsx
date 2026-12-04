"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight, Check, RotateCcw, X } from "lucide-react"
import { Link } from "@/i18n/routing"
import type { ModuloQuiz } from "@/lib/membros/quizEbook"
import { guardarResultado } from "@/components/membros/QuizProgresso"

/**
 * Um módulo do quiz: uma pergunta de cada vez, com a explicação do ebook logo
 * a seguir a responder, e o resultado no fim. O melhor resultado fica no
 * browser do membro (só serve para marcar os módulos feitos).
 */
export function QuizModulo({ modulo, seguinte }: { modulo: ModuloQuiz; seguinte: { slug: string; titulo: string } | null }) {
  const t = useTranslations("membros.quiz")
  const [i, setI] = useState(0)
  const [escolha, setEscolha] = useState<number | null>(null)
  const [certas, setCertas] = useState(0)
  const [fim, setFim] = useState(false)

  const total = modulo.perguntas.length
  const p = modulo.perguntas[i]!
  const respondida = escolha !== null

  function responder(k: number) {
    if (respondida) return
    setEscolha(k)
    if (k === p.certa) setCertas((n) => n + 1)
  }

  function avancar() {
    if (i + 1 < total) {
      setI(i + 1)
      setEscolha(null)
      return
    }
    guardarResultado(modulo.slug, certas, total)
    setFim(true)
  }

  function repetir() {
    setI(0)
    setEscolha(null)
    setCertas(0)
    setFim(false)
  }

  if (fim) {
    const tudo = certas === total
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t("resultado")}</p>
        <p className="mt-2 text-5xl font-bold tabular-nums">
          {certas}/{total}
        </p>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">{tudo ? t("perfeito") : t("quaseLa")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={repetir}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("repetir")}
          </button>
          {seguinte ? (
            <Link
              href={`/membros/quiz/${seguinte.slug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-950 hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("proximoModulo", { titulo: seguinte.titulo })}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              href="/membros/quiz"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-950 hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("verModulos")}
            </Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium tabular-nums text-muted-foreground">
          {t("pergunta", { n: i + 1, total })}
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((i + (respondida ? 1 : 0)) / total) * 100}%` }} />
        </div>
      </div>

      <fieldset className="rounded-2xl border border-border bg-card p-5 sm:p-8">
        <legend className="sr-only">{p.pergunta}</legend>
        <h2 className="text-xl font-bold leading-snug sm:text-2xl" aria-hidden="true">
          {p.pergunta}
        </h2>
        <div className="mt-6 grid gap-3">
          {p.opcoes.map((o, k) => {
            const certa = k === p.certa
            const escolhida = k === escolha
            const estado = !respondida
              ? "border-white/15 hover:border-white/40 hover:bg-white/5"
              : certa
                ? "border-emerald-500/70 bg-emerald-500/10"
                : escolhida
                  ? "border-red-500/70 bg-red-500/10"
                  : "border-white/10 opacity-60"
            return (
              <button
                key={k}
                type="button"
                onClick={() => responder(k)}
                disabled={respondida}
                aria-pressed={escolhida}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:text-base ${estado}`}
              >
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-current/30 text-xs font-bold">
                  {respondida && certa ? (
                    <Check className="size-4 text-emerald-400" aria-hidden="true" />
                  ) : respondida && escolhida ? (
                    <X className="size-4 text-red-400" aria-hidden="true" />
                  ) : (
                    String.fromCharCode(65 + k)
                  )}
                </span>
                <span>{o}</span>
              </button>
            )
          })}
        </div>

        {respondida && (
          <div role="status" className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <p className={`font-semibold ${escolha === p.certa ? "text-emerald-400" : "text-red-400"}`}>
              {escolha === p.certa ? t("certo") : t("errado")}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{t("noEbook", { cap: modulo.capitulo })}</span> {p.explicacao}
            </p>
          </div>
        )}
      </fieldset>

      {respondida && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={avancar}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {i + 1 < total ? t("seguinte") : t("verResultado")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
