import { getLocale, getTranslations } from "next-intl/server"
import { BadgeCheck, Eye, Lock, PenLine, BookOpen } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoCarteira } from "@/lib/carteira/acesso"
import { lerCarteira, taparCarteira } from "@/lib/carteira/dados"
import { formatarPeso } from "@/lib/carteira/pesos"
import { CarteiraMembro } from "@/components/carteira/CarteiraMembro"
import { CarteiraFechada } from "@/components/carteira/CarteiraFechada"

export async function generateMetadata() {
  const t = await getTranslations("carteira")
  return { title: t("metaTitle"), description: t("metaDescription") }
}

// Depende de quem pede e muda sempre que o Tiago mexe: nunca em cache partilhada.
export const dynamic = "force-dynamic"

export default async function CarteiraPage({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const [user, locale, t, { ver }] = await Promise.all([getUser(), getLocale(), getTranslations("carteira"), searchParams])
  const acesso = await acessoCarteira(user)
  const carteira = await lerCarteira()

  // Só um admin pode pedir a vista tapada (para ver o que os outros veem).
  const vistaMembro = acesso.membro && !(acesso.admin && ver === "tapada")
  const dataCurta = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  const ano = new Date().getUTCFullYear()

  const tapada = taparCarteira(carteira)
  const pesos = carteira.posicoes.map((p) => p.peso)
  const top3 = pesos.slice(0, 3).reduce((s, p) => s + p, 0)
  const ultima = tapada.atualizadaEm ? dataCurta.format(new Date(tapada.atualizadaEm)) : "—"

  const stats = [
    { label: t("stats.posicoes"), value: String(tapada.nPosicoes), fechado: false },
    { label: t("stats.ultima"), value: ultima, fechado: false },
    { label: t("stats.movimentosAno", { ano }), value: String(tapada.nMovimentosAno), fechado: false },
    { label: t("stats.top3"), value: pesos.length ? formatarPeso(top3, locale) : "—", fechado: !vistaMembro },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div className="max-w-2xl">
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            {vistaMembro ? <BadgeCheck className="size-3.5" aria-hidden="true" /> : <Lock className="size-3.5" aria-hidden="true" />}
            {vistaMembro ? t("eyebrowMembro") : t("eyebrowTapada")}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t("subtitle")}</p>
          <Link
            href="/membros/ebook-regras"
            className="mt-3 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <BookOpen className="size-4" aria-hidden="true" />
            {t("regras")}
          </Link>
        </div>
        {acesso.admin && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={vistaMembro ? { pathname: "/membros/carteira", query: { ver: "tapada" } } : "/membros/carteira"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Eye className="size-4" aria-hidden="true" />
              {vistaMembro ? t("admin.verTapada") : t("admin.verMembro")}
            </Link>
            <Link
              href="/admin/carteira"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <PenLine className="size-4" aria-hidden="true" />
              {t("admin.registar")}
            </Link>
          </div>
        )}
      </header>

      {acesso.admin && !vistaMembro && (
        <p role="status" className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary">{t("admin.aPreVer")}</p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, fechado }) => (
          <div key={label} className="rounded-2xl border border-border bg-card px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            {fechado ? (
              <p className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-muted-foreground/70">
                <Lock className="size-5" aria-hidden="true" />
                <span className="sr-only">{t("tapada.fechado")}</span>
                <span aria-hidden="true" className="select-none blur-[6px]">00,0 %</span>
              </p>
            ) : (
              <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
            )}
          </div>
        ))}
      </div>

      {vistaMembro ? (
        <CarteiraMembro carteira={carteira} locale={locale} />
      ) : (
        <CarteiraFechada
          tapada={tapada}
          locale={locale}
          sessao={acesso.sessao}
          soPro={acesso.sessao && !acesso.membro && !!user && (await temSoPro(user.id))}
        />
      )}

      <p className="border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">{t("aviso")}</p>
    </div>
  )
}

/** Conta com o "BullValue PRO" sozinho: a mensagem muda (já paga a plataforma, falta o grupo). */
async function temSoPro(userId: string): Promise<boolean> {
  const { prisma } = await import("@/lib/prisma")
  const conta = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } }).catch(() => null)
  return conta?.plan === "PRO"
}
