import type { TipoMovimento } from "@/lib/carteira/pesos"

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
  title: string
  url?: string
  description: string
  color: number
  fields?: { name: string; value: string; inline?: boolean }[]
  /** "attachment://carteira.png": o cartão vai anexado ao pedido (ver enviarWebhook). */
  image?: { url: string }
  footer: { text: string }
  timestamp: string
}

export type DiscordMensagem = {
  content?: string
  embeds: DiscordEmbed[]
  components?: { type: 1; components: { type: 2; style: 5; label: string; url: string }[] }[]
  allowed_mentions: { parse: never[]; roles: string[] }
  attachments?: { id: number; filename: string }[]
}

export const NOME_CARTAO = "carteira.png"

const DOURADO = 0xb8873b
const CORES: Record<TipoMovimento, number> = {
  ENTRADA: 0x34d399,
  REFORCO: 0x34d399,
  REDUCAO: 0xfbbf24,
  SAIDA: 0xf87171,
}
const TITULOS: Record<TipoMovimento, string> = {
  ENTRADA: "Nova posição",
  REFORCO: "Reforço",
  REDUCAO: "Redução",
  SAIDA: "Venda total",
}
const TEASER: Record<TipoMovimento, string> = {
  ENTRADA: "Entrou uma **empresa nova** na carteira do Tiago.",
  REFORCO: "O Tiago **reforçou** uma posição que já tinha.",
  REDUCAO: "O Tiago **reduziu** uma das posições.",
  SAIDA: "**Saiu uma empresa** da carteira do Tiago.",
}

// O aviso legal já está no cartão; aqui fica só a assinatura.
const RODAPE = "Carteira pessoal do Tiago Costa"

export function urlCarteira(site: string, origem: "publico" | "privado"): string {
  const base = `${site.replace(/\/$/, "")}/membros/carteira`
  return origem === "publico" ? `${base}?utm_source=discord&utm_medium=aviso&utm_campaign=carteira` : base
}

function palavras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length
}

function mencao(roleId: string | undefined): Pick<DiscordMensagem, "content" | "allowed_mentions"> {
  return roleId
    ? { content: `<@&${roleId}>`, allowed_mentions: { parse: [], roles: [roleId] } }
    : { allowed_mentions: { parse: [], roles: [] } }
}

const comCartao = { image: { url: `attachment://${NOME_CARTAO}` } }
const anexo = { attachments: [{ id: 0, filename: NOME_CARTAO }] }

export function mensagemPrivada(m: MovimentoAviso, opts: { site: string; roleId?: string }): DiscordMensagem {
  return {
    ...mencao(opts.roleId),
    ...anexo,
    embeds: [
      {
        title: `${TITULOS[m.tipo]} · ${m.nome} (${m.ticker})`,
        url: urlCarteira(opts.site, "privado"),
        description: m.porque.slice(0, 4000),
        color: CORES[m.tipo],
        ...comCartao,
        footer: { text: RODAPE },
        timestamp: m.feitoEm.toISOString(),
      },
    ],
    components: [
      { type: 1, components: [{ type: 2, style: 5, label: "Ver a carteira", url: urlCarteira(opts.site, "privado") }] },
    ],
  }
}

export function mensagemPublica(m: MovimentoAviso, opts: { site: string; roleId?: string }): DiscordMensagem {
  const n = palavras(m.porque)
  return {
    ...mencao(opts.roleId),
    ...anexo,
    embeds: [
      {
        title: "Movimento na carteira",
        url: urlCarteira(opts.site, "publico"),
        description: `${TEASER[m.tipo]}\nQual é a empresa, com que peso ficou e porquê${n > 0 ? ` (${n} palavras do Tiago)` : ""} está no grupo.`,
        color: DOURADO,
        ...comCartao,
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
 * Com `cartao`, o pedido vai em multipart: o JSON em `payload_json` e a
 * imagem em `files[0]`, que o embed referencia por attachment://carteira.png.
 *
 * `with_components=true` deixa um webhook normal mandar botões de LINK (os
 * interativos continuam reservados a aplicações). Se o Discord recusar os
 * componentes, tenta outra vez sem eles — o link também está no título.
 */
export async function enviarWebhook(url: string, msg: DiscordMensagem, cartao?: Buffer): Promise<boolean> {
  const tentar = async (corpo: DiscordMensagem, comBotoes: boolean) => {
    const destino = `${url}${url.includes("?") ? "&" : "?"}wait=true${comBotoes ? "&with_components=true" : ""}`
    let init: RequestInit
    if (cartao) {
      const form = new FormData()
      form.append("payload_json", JSON.stringify(corpo))
      form.append("files[0]", new Blob([new Uint8Array(cartao)], { type: "image/png" }), NOME_CARTAO)
      init = { method: "POST", body: form }
    } else {
      // Sem cartão, nada de referências a um anexo que não vai.
      const semAnexo = {
        ...corpo,
        attachments: undefined,
        embeds: corpo.embeds.map((e) => ({ ...e, image: e.image?.url.startsWith("attachment://") ? undefined : e.image })),
      }
      init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(semAnexo) }
    }
    const res = await fetch(destino, { ...init, signal: AbortSignal.timeout(15_000) })
    return res.status
  }

  try {
    const estado = await tentar(msg, true)
    if (estado >= 200 && estado < 300) return true
    if (estado === 400 && msg.components) {
      const outra = await tentar({ ...msg, components: undefined }, false)
      return outra >= 200 && outra < 300
    }
    console.warn(`[carteira] webhook do Discord respondeu ${estado}`)
    return false
  } catch (erro) {
    console.warn("[carteira] webhook do Discord falhou:", erro instanceof Error ? erro.name : "erro")
    return false
  }
}
