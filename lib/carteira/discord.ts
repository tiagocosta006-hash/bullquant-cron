import { formatarPeso, type TipoMovimento } from "@/lib/carteira/pesos"

/**
 * Avisos da Carteira do Tiago no Discord — por WEBHOOK de canal, sem bot.
 *
 * Dois avisos por movimento:
 *
 *  - PRIVADO (canal só de membros): tudo — empresa, pesos, o porquê.
 *  - PÚBLICO (canal aberto, menciona só o cargo opcional "Alertas da
 *    carteira"): diz QUE houve um movimento e de que tipo, mas tapa a empresa,
 *    os pesos e o porquê. É o que dá vontade de desbloquear sem revelar nada
 *    que seja do grupo. No máximo UM por dia (a regra vive na ação do admin).
 *
 * Os payloads são construídos por funções puras, as mesmas que alimentam a
 * pré-visualização em /admin/carteira — o que o Tiago vê lá é o que sai.
 *
 * Mensagens só em português: o servidor do Discord é português.
 */

export type MovimentoAviso = {
  tipo: TipoMovimento
  ticker: string
  nome: string
  pesoAntes: number
  pesoDepois: number
  porque: string
  feitoEm: Date
  logoUrl?: string | null
}

export type DiscordEmbed = {
  author?: { name: string }
  title: string
  url?: string
  description: string
  color: number
  fields: { name: string; value: string; inline?: boolean }[]
  thumbnail?: { url: string }
  footer: { text: string }
  timestamp: string
}

export type DiscordMensagem = {
  content?: string
  embeds: DiscordEmbed[]
  components?: { type: 1; components: { type: 2; style: 5; label: string; url: string }[] }[]
  allowed_mentions: { parse: never[]; roles: string[] }
}

const DOURADO = 0xb8873b
const CORES: Record<TipoMovimento, number> = {
  ENTRADA: 0x10b981,
  REFORCO: 0x10b981,
  REDUCAO: 0xf59e0b,
  SAIDA: 0xef4444,
}
const ICONES: Record<TipoMovimento, string> = { ENTRADA: "🟢", REFORCO: "🟢", REDUCAO: "🟠", SAIDA: "🔴" }
const TITULOS: Record<TipoMovimento, string> = {
  ENTRADA: "Nova posição",
  REFORCO: "Reforço",
  REDUCAO: "Redução",
  SAIDA: "Venda total",
}
const TEASER: Record<TipoMovimento, string> = {
  ENTRADA: "Entrou uma **empresa nova** na carteira.",
  REFORCO: "O Tiago **reforçou** uma posição que já tinha.",
  REDUCAO: "O Tiago **reduziu** uma das posições.",
  SAIDA: "**Saiu uma empresa** da carteira.",
}

const RODAPE = "Carteira pessoal do Tiago Costa · não é recomendação de investimento"
const AUTOR = "Carteira do Tiago"
const TAPADO = "`██████████`"
const PESO_TAPADO = "`██,█ %`"

export function urlCarteira(site: string, origem: "publico" | "privado"): string {
  const base = `${site.replace(/\/$/, "")}/carteira`
  return origem === "publico" ? `${base}?utm_source=discord&utm_medium=aviso&utm_campaign=carteira` : base
}

function data(d: Date): string {
  return new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Lisbon" }).format(d)
}

function palavras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length
}

function mencao(roleId: string | undefined): Pick<DiscordMensagem, "content" | "allowed_mentions"> {
  return roleId
    ? { content: `<@&${roleId}>`, allowed_mentions: { parse: [], roles: [roleId] } }
    : { allowed_mentions: { parse: [], roles: [] } }
}

export function mensagemPrivada(m: MovimentoAviso, opts: { site: string; roleId?: string }): DiscordMensagem {
  const peso =
    m.tipo === "ENTRADA"
      ? `${formatarPeso(m.pesoDepois)} da carteira`
      : m.tipo === "SAIDA"
        ? `${formatarPeso(m.pesoAntes)} → 0 %`
        : `${formatarPeso(m.pesoAntes)} → ${formatarPeso(m.pesoDepois)}`

  return {
    ...mencao(opts.roleId),
    embeds: [
      {
        author: { name: AUTOR },
        title: `${ICONES[m.tipo]} ${TITULOS[m.tipo]} · ${m.nome} (${m.ticker})`,
        url: urlCarteira(opts.site, "privado"),
        description: m.porque.slice(0, 4000),
        color: CORES[m.tipo],
        fields: [
          { name: "Peso", value: peso, inline: true },
          { name: "Data", value: data(m.feitoEm), inline: true },
        ],
        thumbnail: m.logoUrl ? { url: m.logoUrl } : undefined,
        footer: { text: RODAPE },
        timestamp: m.feitoEm.toISOString(),
      },
    ],
    components: [
      { type: 1, components: [{ type: 2, style: 5, label: "Ver a carteira completa", url: urlCarteira(opts.site, "privado") }] },
    ],
  }
}

export function mensagemPublica(m: MovimentoAviso, opts: { site: string; roleId?: string }): DiscordMensagem {
  const peso = m.tipo === "ENTRADA" ? `— → ${PESO_TAPADO}` : m.tipo === "SAIDA" ? `${PESO_TAPADO} → 0 %` : `${PESO_TAPADO} → ${PESO_TAPADO}`
  const n = palavras(m.porque)

  return {
    ...mencao(opts.roleId),
    embeds: [
      {
        author: { name: AUTOR },
        title: "🔒 O Tiago mexeu na carteira",
        url: urlCarteira(opts.site, "publico"),
        description: `${TEASER[m.tipo]}\n\nQual é a empresa, com que peso ficou e porquê — está tudo no grupo.`,
        color: DOURADO,
        fields: [
          { name: "Empresa", value: TAPADO, inline: true },
          { name: "Peso", value: peso, inline: true },
          { name: "Porquê", value: `🔒 Explicação do Tiago${n > 0 ? ` (${n} palavras)` : ""}, só para membros` },
        ],
        footer: { text: RODAPE },
        timestamp: m.feitoEm.toISOString(),
      },
    ],
    components: [
      { type: 1, components: [{ type: 2, style: 5, label: "Desbloquear a carteira", url: urlCarteira(opts.site, "publico") }] },
    ],
  }
}

/**
 * Envia para um webhook de canal. Nunca lança: o movimento fica gravado na
 * mesma, e o aviso que falhou fica com a data a null (dá para ver no admin).
 *
 * `with_components=true` deixa um webhook normal mandar botões de LINK (os
 * interativos continuam reservados a aplicações). Se o Discord recusar os
 * componentes, tenta outra vez sem eles — o link também está no título.
 */
export async function enviarWebhook(url: string, msg: DiscordMensagem): Promise<boolean> {
  const tentar = async (corpo: DiscordMensagem, comBotoes: boolean) => {
    const destino = `${url}${url.includes("?") ? "&" : "?"}wait=true${comBotoes ? "&with_components=true" : ""}`
    const res = await fetch(destino, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(10_000),
    })
    return res.status
  }

  try {
    const estado = await tentar(msg, true)
    if (estado >= 200 && estado < 300) return true
    if (estado === 400 && msg.components) {
      const semBotoes = { ...msg, components: undefined }
      const outra = await tentar(semBotoes, false)
      return outra >= 200 && outra < 300
    }
    console.warn(`[carteira] webhook do Discord respondeu ${estado}`)
    return false
  } catch (erro) {
    console.warn("[carteira] webhook do Discord falhou:", erro instanceof Error ? erro.name : "erro")
    return false
  }
}
