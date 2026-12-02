import { getLocale, getTranslations } from "next-intl/server"
import type { MembroConteudoTipo } from "@prisma/client"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { lerConteudos, logosDe } from "@/lib/membros/dados"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { ConteudoCard } from "@/components/membros/ConteudoCard"

/** Página "todos os vídeos" / "todas as análises": grelha de capas. */
/** "analises" junta análises e dossiês: é tudo o que é para ler sobre empresas. */
const TIPOS: Record<"videos" | "podcasts" | "analises", MembroConteudoTipo[]> = {
  videos: ["VIDEO"],
  podcasts: ["PODCAST"],
  analises: ["ANALISE", "DOSSIE"],
}

export async function ListaConteudos({ tipo }: { tipo: MembroConteudoTipo }) {
  const [user, locale, t] = await Promise.all([getUser(), getLocale(), getTranslations("membros")])
  const acesso = await acessoMembros(user)
  const chave = tipo === "VIDEO" ? "videos" : tipo === "PODCAST" ? "podcasts" : "analises"
  const itens = await lerConteudos({ tipo: TIPOS[chave], limite: 300 }, acesso)
  const logos = await logosDe(itens.map((c) => c.ticker))

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t(`${chave}.titulo`)}</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t(`${chave}.subtitulo`)}</p>
      </header>

      {!acesso.membro && (
        <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso={`/membros/${chave}`} />
      )}

      {itens.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-12 text-center text-sm text-muted-foreground">{t(`${chave}.vazio`)}</p>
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
