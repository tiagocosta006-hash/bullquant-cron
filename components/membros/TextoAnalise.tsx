import { Fragment, type ReactNode } from "react"

/**
 * Markdown SIMPLES das análises do Tiago, convertido em elementos React (nunca
 * em HTML cru — não há dangerouslySetInnerHTML, logo não há injeção).
 *
 * Suporta o que ele usa a escrever: títulos (## e ###), parágrafos, listas
 * (- e 1.), **negrito**, *itálico* e [ligações](https://...). O resto fica
 * como texto.
 */

function emLinha(texto: string, chave: string): ReactNode[] {
  const partes: ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g
  let ultimo = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index))
    const k = `${chave}-${i++}`
    if (m[1]) partes.push(<strong key={k} className="font-semibold text-foreground">{m[1]}</strong>)
    else if (m[2]) partes.push(<em key={k}>{m[2]}</em>)
    else if (m[3] && m[4]) {
      const externo = m[4].startsWith("http")
      partes.push(
        <a
          key={k}
          href={m[4]}
          className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
          {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {m[3]}
        </a>,
      )
    }
    ultimo = re.lastIndex
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return partes
}

type Bloco =
  | { t: "h2" | "h3" | "p"; texto: string }
  | { t: "ul" | "ol"; itens: string[] }

function blocos(md: string): Bloco[] {
  const out: Bloco[] = []
  let para: string[] = []
  const fecharPara = () => {
    if (para.length) out.push({ t: "p", texto: para.join(" ") })
    para = []
  }
  for (const bruta of md.replace(/\r\n/g, "\n").split("\n")) {
    const l = bruta.trim()
    if (!l) { fecharPara(); continue }
    const h = l.match(/^(#{2,3})\s+(.*)$/)
    const ul = l.match(/^[-*]\s+(.*)$/)
    const ol = l.match(/^\d+[.)]\s+(.*)$/)
    if (h) { fecharPara(); out.push({ t: h[1].length === 2 ? "h2" : "h3", texto: h[2] }); continue }
    if (ul || ol) {
      fecharPara()
      const tipo = ul ? "ul" : "ol"
      const item = (ul ?? ol)![1]
      const ant = out[out.length - 1]
      if (ant && ant.t === tipo) ant.itens.push(item)
      else out.push({ t: tipo, itens: [item] })
      continue
    }
    para.push(l)
  }
  fecharPara()
  return out
}

export function TextoAnalise({ md }: { md: string }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-foreground/90">
      {blocos(md).map((b, i) => {
        const k = `b${i}`
        switch (b.t) {
          case "h2":
            return <h2 key={k} className="pt-2 text-xl font-bold tracking-tight text-foreground">{emLinha(b.texto, k)}</h2>
          case "h3":
            return <h3 key={k} className="pt-1 text-lg font-semibold text-foreground">{emLinha(b.texto, k)}</h3>
          case "ul":
          case "ol": {
            const Lista = b.t
            return (
              <Lista key={k} className={`space-y-1.5 pl-5 ${b.t === "ul" ? "list-disc" : "list-decimal"} marker:text-muted-foreground`}>
                {b.itens.map((it, j) => <li key={j}>{emLinha(it, `${k}-${j}`)}</li>)}
              </Lista>
            )
          }
          default:
            return <p key={k}>{emLinha(b.texto, k).map((n, j) => <Fragment key={j}>{n}</Fragment>)}</p>
        }
      })}
    </div>
  )
}
