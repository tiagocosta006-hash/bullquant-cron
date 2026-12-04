import { getLocale, getTranslations } from "next-intl/server"
import type { MembroConteudoTipo } from "@prisma/client"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { lerConteudos, logosDe } from "@/lib/membros/dados"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { ConteudoCard } from "@/components/membros/ConteudoCard"

/**
 * Página "Conteúdos": tudo o que há na plataforma numa grelha, com filtros
 * em vez de uma aba por tipo. "analises" junta análises e dossiês: é tudo o
 * que é para ler sobre empresas.
 */
export const FILTROS = ["todos", "videos", "podcasts", "analises"] as const
export type Filtro = (typeof FILTROS)[number]

const TIPOS: Record<Filtro, MembroConteudoTipo[] | undefined> = {
  todos: undefined,
  videos: ["VIDEO"],
  podcasts: ["PODCAST"],
  analises: ["ANALISE", "DOSSIE"],
}

export function lerFiltro(valor: string | undefined): Filtro {
  return (FILTROS as readonly string[]).includes(valor ?? "") ? (valor as Filtro) : "todos"
}

export async function ListaConteudos({ filtro }: { filtro: Filtro }) {
  const [user, locale, t] = await Promise.all([getUser(), getLocale(), getTranslations("membros")])
  const acesso = await acessoMembros(user)
  const itens = await lerConteudos({ tipo: TIPOS[filtro], limite: 300 }, acesso)
  const logos = await logosDe(itens.map((c) => c.ticker))

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("conteudos.titulo")}</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t("conteudos.subtitulo")}</p>
      </header>

      <nav aria-label={t("conteudos.filtrosAria")} className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <Link
            key={f}
            href={f === "todos" ? "/membros/conteudos" : { pathname: "/membros/conteudos", query: { tipo: f } }}
            aria-current={f === filtro ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
              f === filtro
                ? "border-white bg-white text-slate-950"
                : "border-white/15 text-white/75 hover:border-white/35 hover:text-white"
            }`}
          >
            {t(`conteudos.filtros.${f}`)}
          </Link>
        ))}
      </nav>

      {!acesso.membro && (
        <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso="/membros/conteudos" />
      )}

      {itens.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-12 text-center text-sm text-muted-foreground">{t("conteudos.vazio")}</p>
      ) : (
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {itens.map((c) => (
            <ConteudoCard key={c.id} c={c} locale={locale} logo={c.ticker ? logos[c.ticker] : null} layout="grelha" />
          ))}
        </div>
      )}
    </div>
  )
}
