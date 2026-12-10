import { NextResponse, type NextRequest } from "next/server"
import { CONSENT_VERSION_MIC, emailValido, pedirConsentimento } from "@/lib/marketing"
import { sendNewsletterConfirmEmail } from "@/lib/resend"
import { grantMicViewer } from "@/lib/mic/access"

/**
 * POST /api/newsletter/mic — quem não tem conta deixa o e-mail na página do
 * MIC e passa a ver a carteira. Fica debaixo de /api/newsletter para herdar o
 * rate limit desse bucket no middleware.
 *
 * O consentimento segue as regras de lib/marketing.ts: texto ao lado do botão,
 * e só conta depois do clique no e-mail. O acesso à carteira é dado logo — o
 * cookie não depende da confirmação.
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
    const { token, jaConfirmado } = await pedirConsentimento({
      email: body.email, origem: "mic", locale, versao: CONSENT_VERSION_MIC,
    })
    if (!jaConfirmado) {
      const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "")
      await sendNewsletterConfirmEmail(
        body.email.trim().toLowerCase(),
        `${site}/api/newsletter/confirmar?t=${encodeURIComponent(token)}&l=${locale}`,
        locale,
        "mic",
      )
    }
  } catch (e) {
    console.error("[newsletter/mic] falha ao registar pedido:", e)
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 })
  }
  if (!await grantMicViewer()) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 })
  }
  return NextResponse.json({ ok: true })
}
