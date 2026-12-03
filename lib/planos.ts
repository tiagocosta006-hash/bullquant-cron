/**
 * Os planos à venda no site — fonte ÚNICA do preço e do plano da Whop.
 *
 * Os preços (e os dias grátis) têm de ser iguais aos dos planos na Whop (impostos INCLUÍDOS,
 * tax_type "inclusive"): é o que o checkout cobra, e o preço anunciado a
 * consumidores é o preço final. Mudar um preço é mudar aqui E na Whop.
 *
 * Sem segredos: os ids dos planos e dos produtos aparecem nos próprios links
 * de checkout, por isso isto pode ir para o browser.
 */
export type PlanoId = "pro" | "comunidade" | "semestral"

export const PLANOS: Record<PlanoId, { whopPlano: string; whopProduto: string; preco: number; meses: 1 | 6; diasGratis?: number }> = {
  /** Só a plataforma. Produto "BullValue PRO" (oculto na loja da Whop). */
  pro: { whopPlano: "plan_5qUb5vb35EzYM", whopProduto: "prod_IqTFWobXaDpeN", preco: 7, meses: 1 },
  /**
   * Plataforma + comunidade TC Value Group. Produto "TCosta Group" (o da comunidade, que também dá PRO).
   * Primeiros 7 dias grátis: tem de ser igual ao trial_period_days do plano na Whop.
   */
  comunidade: { whopPlano: "plan_pN9S9ki0o3vhI", whopProduto: "prod_48E2j9tWRNacG", preco: 9.97, meses: 1, diasGratis: 7 },
  /**
   * O mesmo produto (TCosta Group), pago de 6 em 6 meses: 44,90 € em vez de
   * 6 × 9,97 € = 59,82 € — cerca de 25% de desconto. Plano "Semestral" na Whop
   * (billing_period 180 dias, 7 dias grátis). Como o produto é o mesmo, o
   * webhook e o acesso à carteira tratam-no exatamente como o mensal.
   */
  semestral: { whopPlano: "plan_Be9fAuG6njfoE", whopProduto: "prod_48E2j9tWRNacG", preco: 44.9, meses: 6, diasGratis: 7 },
}

export const PLANO_IDS = Object.keys(PLANOS) as PlanoId[]

/** Valor vindo de um formulário ou de um URL → plano conhecido (o PRO por omissão). */
export function lerPlano(v: unknown): PlanoId {
  return v === "comunidade" || v === "semestral" ? v : "pro"
}

/** Planos que dão acesso ao grupo (o mesmo produto da Whop, períodos diferentes). */
export function eComunidade(id: PlanoId): boolean {
  return PLANOS[id].whopProduto === PLANOS.comunidade.whopProduto
}

/** Quanto sai por mês, para comparar períodos (44,90 / 6 = 7,48). */
export function precoMensal(id: PlanoId): number {
  return Math.round((PLANOS[id].preco / PLANOS[id].meses) * 100) / 100
}

/** Desconto do semestral face a pagar o mensal 6 vezes, em % inteira (25). */
export function descontoSemestral(): number {
  return Math.round((1 - PLANOS.semestral.preco / (PLANOS.comunidade.preco * 6)) * 100)
}

/** "7" ou "9,97" (pt) / "9.97" (en): sem casas decimais quando o preço é redondo. */
export function precoTexto(preco: number, locale = "pt"): string {
  if (Number.isInteger(preco)) return String(preco)
  const s = preco.toFixed(2)
  return locale === "pt" ? s.replace(".", ",") : s
}
