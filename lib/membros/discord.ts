import type { DiscordMensagem } from "@/lib/carteira/discord"

/**
 * Aviso de conteúdo novo no canal PRIVADO dos membros (mesmo webhook da
 * carteira, salvo se existir DISCORD_MEMBROS_WEBHOOK). Não há aviso público:
 * o vídeo é não listado e não se anuncia fora do grupo.
 */
export function webhookMembros(): string | undefined {
  return process.env.DISCORD_MEMBROS_WEBHOOK || process.env.DISCORD_CARTEIRA_PRIVADO_WEBHOOK
}

export function mensagemConteudo(
  c: { id: string; tipo: "VIDEO" | "PODCAST" | "ANALISE" | "DOSSIE"; titulo: string; resumo: string; ticker: string | null },
  opts: { site: string; roleId?: string },
): DiscordMensagem {
  const url = `${opts.site.replace(/\/$/, "")}/membros/${c.id}`
  const rotulo = { VIDEO: "Vídeo novo", PODCAST: "Podcast novo", ANALISE: "Análise nova", DOSSIE: "Dossiê novo" }[c.tipo]
  return {
    ...(opts.roleId
      ? { content: `<@&${opts.roleId}>`, allowed_mentions: { parse: [], roles: [opts.roleId] } }
      : { allowed_mentions: { parse: [], roles: [] } }),
    embeds: [
      {
        title: `${rotulo}${c.ticker ? ` · ${c.ticker}` : ""} · ${c.titulo}`.slice(0, 256),
        url,
        description: c.resumo.slice(0, 4000),
        color: c.tipo === "VIDEO" || c.tipo === "PODCAST" ? 0xe5483b : 0x3b82f6,
        footer: { text: "Área de membros · TC Group" },
        timestamp: new Date().toISOString(),
      },
    ],
    components: [{ type: 1, components: [{ type: 2, style: 5, label: { VIDEO: "Ver o vídeo", PODCAST: "Ouvir o episódio", ANALISE: "Ler a análise", DOSSIE: "Abrir o dossiê" }[c.tipo], url }] }],
  }
}
