import { Fragment } from "react"
import type { DiscordMensagem } from "@/lib/carteira/discord"

/**
 * Desenha uma mensagem de webhook como o Discord a mostra (tema escuro),
 * a partir do MESMO payload que é enviado. Serve só para o Tiago ver no
 * admin o que vai sair antes de publicar.
 *
 * Cores fixas de propósito: imitam o Discord, não o tema da BullValue.
 */

/** O pouco de markdown que os avisos usam: **negrito**, `código` e quebras de linha. */
function Markdown({ texto }: { texto: string }) {
  return (
    <>
      {texto.split("\n").map((linha, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {linha.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((parte, j) =>
            parte.startsWith("**") ? (
              <strong key={j} className="font-semibold text-white">{parte.slice(2, -2)}</strong>
            ) : parte.startsWith("`") ? (
              <code key={j} className="rounded bg-[#1e1f22] px-1 py-0.5 font-mono text-[0.85em] text-[#dbdee1]">{parte.slice(1, -1)}</code>
            ) : (
              <Fragment key={j}>{parte}</Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  )
}

export function DiscordPreview({ canal, mensagem, cargo }: { canal: string; mensagem: DiscordMensagem; cargo?: string }) {
  const hora = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" }).format(new Date())
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-xs font-medium text-muted-foreground">{canal}</figcaption>
      <div className="rounded-xl bg-[#313338] p-4 font-sans text-[15px] leading-[1.375] text-[#dbdee1]">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#b8873b] text-sm font-bold text-white" aria-hidden="true">BV</span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5">
              <span className="font-medium text-white">BullValue</span>
              <span className="rounded bg-[#5865f2] px-1 text-[10px] font-semibold leading-4 text-white">APP</span>
              <span className="text-xs text-[#949ba4]">{hora}</span>
            </p>
            {mensagem.content && cargo && (
              <p className="mt-0.5">
                <span className="rounded bg-[#5865f2]/30 px-0.5 font-medium text-[#c9cdfb]">@{cargo}</span>
              </p>
            )}
            {mensagem.embeds.map((e, i) => (
              <div key={i} className="mt-1.5 max-w-[520px] overflow-hidden rounded border-l-4 bg-[#2b2d31]" style={{ borderLeftColor: `#${e.color.toString(16).padStart(6, "0")}` }}>
                <div className="flex gap-4 p-3 pr-4">
                  <div className="min-w-0 flex-1">
                    {e.author && <p className="text-xs font-semibold text-white">{e.author.name}</p>}
                    <p className="mt-1 font-semibold text-[#00a8fc]">{e.title}</p>
                    <p className="mt-1 text-sm"><Markdown texto={e.description} /></p>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      {e.fields.map((f) => (
                        <div key={f.name} className={f.inline ? "" : "col-span-2"}>
                          <p className="font-semibold text-white">{f.name}</p>
                          <p><Markdown texto={f.value} /></p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-[#949ba4]">{e.footer.text}</p>
                  </div>
                  {e.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.thumbnail.url} alt="" className="size-16 shrink-0 rounded bg-white/5 object-contain p-1" />
                  )}
                </div>
              </div>
            ))}
            {mensagem.components?.map((linha, i) => (
              <div key={i} className="mt-2 flex gap-2">
                {linha.components.map((b) => (
                  <span key={b.label} className="inline-flex items-center gap-1.5 rounded bg-[#4e5058] px-4 py-1.5 text-sm font-medium text-white">
                    {b.label}
                    <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden="true"><path fill="currentColor" d="M15 2a1 1 0 1 0 0 2h3.6l-7.3 7.3a1 1 0 0 0 1.4 1.4L20 5.4V9a1 1 0 1 0 2 0V3a1 1 0 0 0-1-1h-6ZM5 4a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6a1 1 0 1 0-2 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6a1 1 0 1 0 0-2H5Z" /></svg>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  )
}
