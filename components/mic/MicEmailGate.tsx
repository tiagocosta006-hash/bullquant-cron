"use client"

import { useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Mail } from "lucide-react"
import { Link, useRouter } from "@/i18n/routing"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

type Estado = "idle" | "sending" | "errorEmail" | "errorRate" | "errorGeneric"

/**
 * Porta da carteira do MIC para quem não tem conta: deixa o e-mail (com o
 * consentimento colado ao botão, como na newsletter) e a página recarrega já
 * com a carteira. Quem tem conta BullValue entra pelo login.
 */
export function MicEmailGate({ loginHref }: { loginHref: string }) {
  const t = useTranslations("mic.gate")
  const tn = useTranslations("newsletter")
  const locale = useLocale()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [website, setWebsite] = useState("")
  const [estado, setEstado] = useState<Estado>("idle")

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setEstado("sending")
    try {
      const r = await fetch("/api/newsletter/mic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale, consent: true, website }),
      })
      if (r.ok) return router.refresh()
      if (r.status === 429) return setEstado("errorRate")
      const d = (await r.json().catch(() => ({}))) as { error?: string }
      setEstado(d.error === "email" ? "errorEmail" : "errorGeneric")
    } catch {
      setEstado("errorGeneric")
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center sm:p-8">
      <Mail className="mx-auto size-6 text-primary" aria-hidden="true" />
      <h2 className="mt-3 text-xl font-bold tracking-tight">{t("title")}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{t("text")}</p>
      <form onSubmit={enviar} className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
          value={website} onChange={(e) => setWebsite(e.target.value)} />
        <label htmlFor="mic-email" className="sr-only">Email</label>
        <Input id="mic-email" type="email" required autoComplete="email" placeholder={tn("placeholder")}
          value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1" />
        <Button type="submit" disabled={estado === "sending"} className="font-semibold">
          {estado === "sending" ? tn("sending") : t("button")}
        </Button>
      </form>
      {estado !== "idle" && estado !== "sending" && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">{tn(estado)}</p>
      )}
      <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
        {t.rich("consent", {
          privacy: (chunks) => <Link href="/privacy" target="_blank" className="font-medium text-foreground hover:underline">{chunks}</Link>,
        })}
      </p>
      <p className="mt-4 text-sm text-muted-foreground">
        {t.rich("login", {
          link: (chunks) => <a href={loginHref} className="font-semibold text-primary hover:underline">{chunks}</a>,
        })}
      </p>
    </section>
  )
}
