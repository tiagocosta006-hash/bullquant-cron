import { NextResponse, type NextRequest } from "next/server"
import { CONSENT_VERSION_MIC, emailValido, pedirConsentimento } from "@/lib/marketing"
import { grantMicViewer } from "@/lib/mic/access"

/**
 * POST /api/newsletter/mic — quem não tem conta deixa o e-mail na página do
 * MIC e passa a ver a carteira. Fica debaixo de /api/newsletter para herdar o
 * rate limit desse bucket no middleware.
 *
 * Consentimento numa só etapa: texto colado ao botão, inscrição confirmada no
 * momento (ver `confirmarJa` em lib/marketing.ts). O acesso à carteira é dado
 * logo, por um cookie assinado.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 })
  }
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true })
  }
  if (!emailValido(body.email)) {
    return NextResponse.json({ ok: false, error: "email" }, { status: 400 })
  }
  if (body.consent !== true) {
    return NextResponse.json({ ok: false, error: "consent" }, { status: 400 })
  }

  const locale = body.locale === "en" ? "en" : "pt"
  try {
    // Uma só etapa: o botão com o texto colado é o consentimento, e a
    // inscrição fica confirmada já (sem e-mail de confirmação).
    await pedirConsentimento({
      email: body.email, origem: "mic", locale, versao: CONSENT_VERSION_MIC, confirmarJa: true,
    })
  } catch (e) {
    console.error("[newsletter/mic] falha ao registar pedido:", e)
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 })
  }
  if (!await grantMicViewer()) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 })
  }
  return NextResponse.json({ ok: true })
}
