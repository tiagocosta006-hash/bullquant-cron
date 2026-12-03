import { describe, expect, it } from "vitest"
import { aplicarMovimento, type PosicaoPeso } from "@/lib/carteira/pesos"
import { mensagemPrivada, mensagemPublica } from "@/lib/carteira/discord"

const base: PosicaoPeso[] = [
  { ticker: "AMZN", nome: "Amazon", peso: 0.5 },
  { ticker: "META", nome: "Meta Platforms", peso: 0.3 },
  { ticker: "MSCI", nome: "MSCI", peso: 0.2 },
]
const soma = (ps: PosicaoPeso[]) => Math.round(ps.reduce((s, p) => s + p.peso, 0) * 1e6) / 1e6

describe("aplicarMovimento", () => {
  it("reforço: a posição sobe e as outras encolhem na mesma proporção", () => {
    const r = aplicarMovimento(base, { tipo: "REFORCO", ticker: "msci", nome: "", pesoDepois: 0.36 })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.pesoAntes).toBe(0.2)
    expect(soma(r.posicoes)).toBe(1)
    const amzn = r.posicoes.find((p) => p.ticker === "AMZN")!.peso
    const meta = r.posicoes.find((p) => p.ticker === "META")!.peso
    expect(amzn / meta).toBeCloseTo(0.5 / 0.3, 4)
    expect(amzn).toBeCloseTo(0.4, 6)
  })

  it("entrada nova soma uma posição e mantém 100%", () => {
    const r = aplicarMovimento(base, { tipo: "ENTRADA", ticker: "RACE", nome: "Ferrari", pesoDepois: 0.1 })
    expect(r.ok && r.posicoes.length).toBe(4)
    expect(r.ok && soma(r.posicoes)).toBe(1)
  })

  it("venda total tira a posição e redistribui", () => {
    const r = aplicarMovimento(base, { tipo: "SAIDA", ticker: "META", nome: "", pesoDepois: 0.9 })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.pesoDepois).toBe(0)
    expect(r.posicoes.map((p) => p.ticker)).toEqual(["AMZN", "MSCI"])
    expect(soma(r.posicoes)).toBe(1)
  })

  it("recusa movimentos incoerentes", () => {
    expect(aplicarMovimento(base, { tipo: "ENTRADA", ticker: "AMZN", nome: "", pesoDepois: 0.1 })).toEqual({ ok: false, erro: "jaExiste" })
    expect(aplicarMovimento(base, { tipo: "REFORCO", ticker: "TSLA", nome: "", pesoDepois: 0.1 })).toEqual({ ok: false, erro: "naoExiste" })
    expect(aplicarMovimento(base, { tipo: "REFORCO", ticker: "AMZN", nome: "", pesoDepois: 0.4 })).toEqual({ ok: false, erro: "naoSobe" })
    expect(aplicarMovimento(base, { tipo: "REDUCAO", ticker: "MSCI", nome: "", pesoDepois: 0.3 })).toEqual({ ok: false, erro: "naoDesce" })
    expect(aplicarMovimento(base, { tipo: "REFORCO", ticker: "MSCI", nome: "", pesoDepois: 1 })).toEqual({ ok: false, erro: "pesoInvalido" })
    expect(aplicarMovimento([base[0]], { tipo: "SAIDA", ticker: "AMZN", nome: "", pesoDepois: 0 })).toEqual({ ok: false, erro: "ultimaPosicao" })
  })
})

describe("avisos do Discord", () => {
  const mov = {
    tipo: "REFORCO" as const,
    ticker: "META",
    nome: "Meta Platforms",
    pesoAntes: 0.153,
    pesoDepois: 0.169,
    porque: "A tese mantém-se e o preço caiu sem razão no negócio.",
    feitoEm: new Date("2026-11-20T00:00:00Z"),
  }

  it("o aviso público não revela a empresa, os pesos nem o porquê", () => {
    const texto = JSON.stringify(mensagemPublica(mov, { site: "https://thebullvalue.com", roleId: "123" }))
    expect(texto).not.toContain("META")
    expect(texto).not.toContain("Meta")
    expect(texto).not.toContain("15,3")
    expect(texto).not.toContain("16,9")
    expect(texto).not.toContain("preço caiu")
    expect(texto).toContain("<@&123>")
  })

  it("o público só pode mencionar o cargo dos alertas", () => {
    const msg = mensagemPublica(mov, { site: "https://thebullvalue.com", roleId: "123" })
    expect(msg.allowed_mentions).toEqual({ parse: [], roles: ["123"] })
  })

  it("o privado leva tudo", () => {
    const msg = mensagemPrivada(mov, { site: "https://thebullvalue.com" })
    expect(msg.embeds[0].title).toContain("Meta Platforms (META)")
    expect(msg.embeds[0].description).toContain("preço caiu")
    expect(msg.embeds[0].image?.url).toBe("attachment://carteira.png")
    expect(msg.attachments).toEqual([{ id: 0, filename: "carteira.png" }])
    expect(msg.content).toBeUndefined()
  })
})
