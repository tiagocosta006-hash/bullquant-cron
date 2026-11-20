import { ArrowDownRight, ArrowUpRight, Flag, LogOut, Plus } from "lucide-react"
import type { CarteiraMovimentoTipo } from "@prisma/client"

const ICONES = { INICIO: Flag, ENTRADA: Plus, REFORCO: ArrowUpRight, REDUCAO: ArrowDownRight, SAIDA: LogOut }

/** Verde para o que entra ou cresce, vermelho para o que sai, neutro no resto. */
export function corMovimento(tipo: CarteiraMovimentoTipo): string {
  if (tipo === "ENTRADA" || tipo === "REFORCO") return "text-bull"
  if (tipo === "SAIDA") return "text-bear"
  if (tipo === "REDUCAO") return "text-amber-600 dark:text-amber-400"
  return "text-foreground"
}

export function MovimentoIcone({ tipo }: { tipo: CarteiraMovimentoTipo }) {
  const Icone = ICONES[tipo]
  return (
    <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 ${corMovimento(tipo)}`} aria-hidden="true">
      <Icone className="size-3.5" strokeWidth={2.25} />
    </span>
  )
}
