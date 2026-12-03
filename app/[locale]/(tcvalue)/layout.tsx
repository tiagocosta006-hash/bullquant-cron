import "./tcvalue.css"
import { getTranslations } from "next-intl/server"
import { getUser } from "@/lib/supabase/server"
import { isPulseAdmin } from "@/lib/pulse/server"
import { Link } from "@/i18n/routing"
import { TCValueHeader } from "@/components/tcvalue/TCValueHeader"
import { LegalFooterLinks } from "@/components/legal/LegalFooterLinks"

/** Site pessoal do Tiago (Astro, outro projeto). */
const SITE_TIAGO = "https://tiagocostavalue.com"

/**
 * Plataforma TCValue — a "sala" do grupo do Tiago, dentro da BullValue.
 *
 * Mesmo login, mesma base de dados e mesmas regras de acesso
 * (lib/membros/acesso.ts), mas outra casa: sempre escura, vermelho TCValue,
 * cabeçalho próprio com saídas para a BullValue e para o site do Tiago.
 * Não usa o TopNav, o dock nem o fundo cartográfico da BullValue.
 */
export default async function TCValueLayout({ children }: { children: React.ReactNode }) {
  const [user, t] = await Promise.all([getUser(), getTranslations("tcvalue")])
  const nome = (user?.user_metadata?.name as string | undefined) || user?.email?.split("@")[0] || null
  const iniciais = nome
    ? nome
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]!.toUpperCase())
        .join("")
    : null

  return (
    // .dark liga as variantes dark: dos componentes; .tcvalue troca a paleta.
    <div className="dark tcvalue relative min-h-screen overflow-x-clip">
      <TCValueHeader iniciais={iniciais} sessao={!!user} admin={isPulseAdmin(user?.email)} siteTiago={SITE_TIAGO} />
      <main className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-28 md:px-8 md:pt-24">{children}</main>
      <footer className="border-t border-white/5">
        <div className="mx-auto max-w-[1400px] space-y-4 px-4 py-8 text-sm text-muted-foreground md:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p>
              <span className="font-semibold text-foreground">TC Value Group</span> · {t("rodape.feito")}{" "}
              <Link href="/dashboard" className="text-foreground hover:text-primary">BullValue</Link>
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={SITE_TIAGO} className="hover:text-foreground">{t("siteTiago")}</a>
              <a href="https://discord.gg/S92cDV2UrU" className="hover:text-foreground">Discord</a>
            </div>
          </div>
          <LegalFooterLinks compacto />
        </div>
      </footer>
    </div>
  )
}
