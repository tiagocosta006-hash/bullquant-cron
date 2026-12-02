"use client"

import { Trash2 } from "lucide-react"

/** Botão de apagar com confirmação (apagar não tem volta). */
export function BotaoApagar({ texto, pergunta }: { texto: string; pergunta: string }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(pergunta)) e.preventDefault()
      }}
      className="inline-flex items-center gap-1 font-medium text-destructive hover:underline"
    >
      <Trash2 className="size-3" aria-hidden="true" />
      {texto}
    </button>
  )
}
