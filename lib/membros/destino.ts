/**
 * Para onde vai a pessoa depois de entrar ou de pagar.
 *
 * Quem vem da landing do Tiago (tiagocostavalue.com) traz `destino=membros`:
 * registo → checkout da Whop → /bem-vindo → plataforma TCValue (/membros),
 * sem passar pelo dashboard da BullValue. Sem destino, tudo fica como estava.
 *
 * Lista fechada de propósito: um `destino` livre seria um open redirect.
 */
export type Destino = "membros"

export function lerDestino(v: unknown): Destino | null {
  return v === "membros" ? "membros" : null
}

/** Caminho (sem prefixo de idioma) para onde ir depois de entrar ou pagar. */
export function caminhoDestino(destino: Destino | null, padrao = "/dashboard"): string {
  return destino === "membros" ? "/membros" : padrao
}

/**
 * `redirect` aceite no login: /mic (já existia) e qualquer página da plataforma
 * TCValue (/membros, /membros/videos, /membros/<id>…), em PT ou EN.
 */
export function redirectPermitido(v: unknown): string | null {
  if (typeof v !== "string") return null
  if (v === "/mic" || v === "/en/mic") return v
  return /^(\/en)?\/membros(\/[\w-]+)?$/.test(v) ? v : null
}
