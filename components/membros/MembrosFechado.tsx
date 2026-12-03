import { getTranslations } from "next-intl/server"
import { Check, Lock } from "lucide-react"
import { Link } from "@/i18n/routing"
import { PLANOS, precoTexto } from "@/lib/planos"

/**
 * Caixa de "entrar no grupo" da plataforma TCValue. Nunca manda ninguém para
 * os preços da BullValue:
 *  - sem conta → registo com o plano do grupo e destino=membros (no fim do
 *    pagamento volta para aqui);
 *  - com conta e sem o grupo → checkout direto (POST /api/checkout, o mesmo
 *    formulário dos preços, com o pedido de início imediato explícito).
 */
export async function MembrosFechado({
  locale,
  sessao,
  soPro,
  regresso,
}: {
  locale: string
  sessao: boolean
  soPro: boolean
  /** Para onde volta depois do login. */
  regresso: string
}) {
  const t = await getTranslations("membros.fechado")
  const tc = await getTranslations("pricing.consent")
  const plano = PLANOS.comunidade
  const preco = precoTexto(plano.preco, locale)
  const dias = plano.diasGratis ?? 0
  const botao =
    "mx-auto mt-5 inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-ring"

  return (
    <div id="entrar" className="scroll-mt-24 rounded-2xl border border-primary/25 bg-card p-6 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
        <Lock className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-xl font-bold tracking-tight">{t("titulo")}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{soPro ? t("soPro") : t("texto")}</p>
      <ul className="mx-auto mt-4 max-w-xs space-y-2 text-left text-sm">
        {(["b1", "b2", "b3", "b4"] as const).map((k) => (
          <li key={k} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{t(k)}</span>
          </li>
        ))}
      </ul>

      {sessao ? (
        <form method="post" action="/api/checkout">
          <input type="hidden" name="plano" value="comunidade" />
          <input type="hidden" name="destino" value="membros" />
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="imediato" value="on" />
          <button type="submit" className={botao}>
            <Lock className="size-4" aria-hidden="true" />
            {dias ? tc("startComunidade", { dias }) : t("cta")}
          </button>
          <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
            {dias ? tc("billingTrial", { preco, dias }) : tc("billing", { preco })}{" "}
            {tc.rich("immediate", {
              withdrawal: (c) => (
                <Link href="/withdrawal" className="underline underline-offset-2 hover:text-foreground">
                  {c}
                </Link>
              ),
            })}
          </p>
          {soPro && <p className="mx-auto mt-2 max-w-sm text-xs text-muted-foreground">{tc("upgradeNote")}</p>}
        </form>
      ) : (
        <>
          <Link href={{ pathname: "/register", query: { plano: "comunidade", destino: "membros" } }} className={botao}>
            <Lock className="size-4" aria-hidden="true" />
            {t("cta")}
          </Link>
          <p className="mt-2 text-xs text-muted-foreground">{t("preco", { preco, dias })}</p>
          <Link
            href={{ pathname: "/login", query: { redirect: regresso } }}
            className="mt-3 inline-block rounded-sm text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("entrar")}
          </Link>
        </>
      )}
    </div>
  )
}
