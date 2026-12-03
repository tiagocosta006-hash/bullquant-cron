import fs from "fs"
import path from "path"
import { ImageResponse } from "next/og"
import { formatarPeso, type TipoMovimento } from "@/lib/carteira/pesos"

/**
 * O cartão-imagem que acompanha cada aviso da carteira no Discord (1200×630).
 *
 * Duas versões do MESMO desenho:
 *  - tapada (canal público): o tipo de movimento à vista; a empresa e os
 *    pesos são formas vazias. Não recebe nome, ticker nem pesos — o que não
 *    lhe é passado não pode aparecer na imagem;
 *  - completa (canal dos membros): logo, empresa e pesos antes → depois.
 *
 * Vai como ANEXO do webhook (attachment://carteira.png), não por URL: assim
 * não há nenhuma rota pública que devolva o cartão completo a quem não é membro.
 */

const ler = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), "public", ...p))
let fontes: { name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[] | null = null
function carregarFontes() {
  fontes ??= [
    { name: "Scotch", data: ler("fonts", "scotch-display", "ScotchDisplay-Bold.ttf"), weight: 700, style: "normal" },
    { name: "SF", data: ler("fonts", "sf-ui-text", "SFUIText-Regular.woff"), weight: 400, style: "normal" },
    { name: "SF", data: ler("fonts", "sf-ui-text", "SFUIText-Semibold.woff"), weight: 600, style: "normal" },
    { name: "SF", data: ler("fonts", "sf-ui-text", "SFUIText-Bold.woff"), weight: 700, style: "normal" },
  ]
  return fontes
}

const OURO = "#d6a64a"
const NOITE = "#0f0e0c"
const TIPO: Record<TipoMovimento, string> = { ENTRADA: "Nova posição", REFORCO: "Reforço", REDUCAO: "Redução", SAIDA: "Venda total" }
const COR: Record<TipoMovimento, string> = { ENTRADA: "#34d399", REFORCO: "#34d399", REDUCAO: "#fbbf24", SAIDA: "#f87171" }

export type DadosCartao =
  | { tapado: true; tipo: TipoMovimento; feitoEm: Date }
  | { tapado: false; tipo: TipoMovimento; feitoEm: Date; nome: string; ticker: string; pesoAntes: number; pesoDepois: number; logo?: string | null }

/** Logo remoto → data URI (com limite de tempo); null se falhar, e entra a inicial. */
async function logoInline(url?: string | null): Promise<string | null> {
  if (!url) return null
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) })
    if (!r.ok) return null
    const tipo = r.headers.get("content-type") ?? "image/png"
    if (!tipo.startsWith("image/")) return null
    return `data:${tipo};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`
  } catch {
    return null
  }
}

function Cadeado({ tamanho = 34, cor = OURO }: { tamanho?: number; cor?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

const barra = (largura: number, altura: number, opacidade = 0.12) => (
  <div style={{ width: largura, height: altura, borderRadius: altura / 2, background: `rgba(255,255,255,${opacidade})` }} />
)

export async function gerarCartao(d: DadosCartao): Promise<Buffer> {
  const data = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Lisbon" })
    .format(d.feitoEm)
    .replace(".", "")
    .toUpperCase()
  const logo = d.tapado ? null : await logoInline(d.logo)
  const marca = `data:image/svg+xml;base64,${ler("brand", "logo.svg").toString("base64")}`

  const imagem = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: `radial-gradient(circle at 88% 0%, rgba(214,166,74,0.22), rgba(15,14,12,0) 55%), ${NOITE}`,
          color: "#f5f1e8",
          fontFamily: "SF",
        }}
      >
        {/* topo */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={marca} width={40} height={40} alt="" />
            <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: 5, color: OURO }}>CARTEIRA DO TIAGO</span>
          </div>
          <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: 3, color: "rgba(245,241,232,0.55)" }}>{data}</span>
        </div>

        {/* tipo de movimento */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: 4, color: "rgba(245,241,232,0.5)" }}>MOVIMENTO</span>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ width: 18, height: 18, borderRadius: 9, background: COR[d.tipo] }} />
            <span style={{ fontFamily: "Scotch", fontSize: 92, lineHeight: 1, color: "#ffffff" }}>{TIPO[d.tipo]}</span>
          </div>
        </div>

        {/* a posição */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "26px 30px",
            borderRadius: 24,
            border: "1px solid rgba(214,166,74,0.28)",
            background: "rgba(255,255,255,0.04)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {d.tapado ? (
              <div style={{ width: 84, height: 84, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(214,166,74,0.12)", border: "1px solid rgba(214,166,74,0.35)" }}>
                <Cadeado />
              </div>
            ) : logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} width={84} height={84} alt="" style={{ borderRadius: 20, background: "#ffffff", padding: 10 }} />
            ) : (
              <div style={{ width: 84, height: 84, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(214,166,74,0.15)", fontSize: 40, fontWeight: 700, color: OURO }}>
                {d.ticker.charAt(0)}
              </div>
            )}
            {d.tapado ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {barra(330, 26, 0.16)}
                {barra(150, 18, 0.09)}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 44, fontWeight: 700, color: "#ffffff" }}>{d.nome}</span>
                <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: 2, color: "rgba(245,241,232,0.55)" }}>{d.ticker}</span>
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
            <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: 3, color: "rgba(245,241,232,0.5)" }}>PESO NA CARTEIRA</span>
            {d.tapado ? (
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                {barra(110, 34, 0.16)}
                <span style={{ fontSize: 34, color: "rgba(245,241,232,0.45)" }}>→</span>
                {barra(110, 34, 0.16)}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 44, fontWeight: 700 }}>
                <span style={{ color: "rgba(245,241,232,0.55)" }}>{d.tipo === "ENTRADA" ? "—" : formatarPeso(d.pesoAntes)}</span>
                <span style={{ color: "rgba(245,241,232,0.45)" }}>→</span>
                <span style={{ color: COR[d.tipo] }}>{d.tipo === "SAIDA" ? "0 %" : formatarPeso(d.pesoDepois)}</span>
              </div>
            )}
          </div>
        </div>

        {/* rodapé */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 21 }}>
          {d.tapado ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, color: OURO, fontWeight: 600 }}>
              <Cadeado tamanho={24} />
              <span>A empresa, o peso e o porquê estão no grupo</span>
            </div>
          ) : (
            <span style={{ color: OURO, fontWeight: 600 }}>Exclusivo para membros</span>
          )}
          <span style={{ color: "rgba(245,241,232,0.45)" }}>Não é recomendação de investimento</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: carregarFontes() },
  )
  return Buffer.from(await imagem.arrayBuffer())
}
