"use client"

import { useRef } from "react"
import { useTranslations } from "next-intl"
import { ChevronLeft, ChevronRight } from "lucide-react"

/**
 * Fila horizontal (estilo streaming). Desliza com o dedo/trackpad; no
 * computador aparecem setas ao passar o rato. Os cartões chegam já
 * renderizados no servidor (children).
 */
export function Fila({ titulo, acao, children }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode }) {
  const t = useTranslations("membros")
  const ref = useRef<HTMLDivElement>(null)
  const mover = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" })
  }

  return (
    <section className="group/fila relative space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">{titulo}</h2>
        {acao}
      </div>
      <div className="relative">
        <div
          ref={ref}
          style={{ scrollbarWidth: "none" }}
          className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 pt-1 sm:-mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        <button
          type="button"
          onClick={() => mover(-1)}
          aria-label={t("anterior")}
          className="absolute -left-3 top-[calc(50%-1.5rem)] hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 shadow-lg opacity-0 transition-opacity hover:bg-accent focus-visible:opacity-100 group-hover/fila:opacity-100 sm:flex"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => mover(1)}
          aria-label={t("seguinte")}
          className="absolute -right-3 top-[calc(50%-1.5rem)] hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 shadow-lg opacity-0 transition-opacity hover:bg-accent focus-visible:opacity-100 group-hover/fila:opacity-100 sm:flex"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
