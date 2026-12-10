/**
 * Verificação do cookie de leitor (bv_mic_viewer) no middleware, que corre em
 * Edge e não tem node:crypto. Mesma assinatura que lib/mic/access.ts
 * (HMAC-SHA256 de `viewer:${MIC_SHARED_PASSWORD}` sobre o prazo), com Web Crypto.
 */
export const VIEWER_COOKIE = "bv_mic_viewer"

export async function leitorValido(token: string | undefined): Promise<boolean> {
  const segredo = process.env.MIC_SHARED_PASSWORD
  if (!token || !segredo || segredo.length < 12 || !/^\d{10}\.[a-f0-9]{64}$/.test(token)) return false
  const [prazo, assinatura] = token.split(".")
  if (Number(prazo) <= Math.floor(Date.now() / 1000)) return false
  const enc = new TextEncoder()
  const chave = await crypto.subtle.importKey("raw", enc.encode(`viewer:${segredo}`), { name: "HMAC", hash: "SHA-256" }, false, ["verify"])
  const bytes = new Uint8Array(assinatura.match(/../g)!.map((h) => parseInt(h, 16)))
  return crypto.subtle.verify("HMAC", chave, bytes, enc.encode(prazo))
}
