import { getTranslations } from "next-intl/server"

/**
 * Faixa no topo do login e do registo quando a pessoa vem para o TCValue
 * (landing do Tiago ou /membros). Diz-lhe onde está e para onde vai — a conta
 * é a mesma da BullValue, mas no fim abre a plataforma do grupo.
 */
export async function EntradaTCValue({ modo }: { modo: "login" | "registo" }) {
  const t = await getTranslations("tcvalue.entrada")
  return (
    <div className="mb-8 overflow-hidden rounded-2xl bg-[#0a0b0e] p-5 text-white shadow-lg shadow-black/10 sm:mx-auto sm:w-full sm:max-w-sm">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/membros/marca/tcvalue-group-branco.webp" alt="TC Value Group" width={273} height={96} className="h-10 w-auto" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-white/80">{modo === "login" ? t("login") : t("registo")}</p>
      <p className="mt-2 text-xs text-white/50">{t("mesmaConta")}</p>
    </div>
  )
}
