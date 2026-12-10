import { NextResponse, type NextRequest } from "next/server"
import { confirmarPorToken } from "@/lib/marketing"
import { grantMicViewer } from "@/lib/mic/access"
import { irParaEstado } from "../estado"

/**
 * GET /api/newsletter/confirmar?t=… — o clique da dupla confirmação.
 *
 * Inscrições feitas na página do MIC voltam à carteira, já com o acesso de
 * leitor neste dispositivo (o e-mail pode ser aberto noutro, ex. telemóvel).
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("t") ?? ""
  const origem = token.length > 10 ? await confirmarPorToken(token).catch(() => null) : null
  if (origem === "mic" && await grantMicViewer()) {
    const prefixo = request.nextUrl.searchParams.get("l") === "en" ? "/en" : ""
    return NextResponse.redirect(new URL(`${prefixo}/mic`, request.nextUrl.origin), 303)
  }
  return irParaEstado(request, origem ? "confirmado" : "invalido")
}
