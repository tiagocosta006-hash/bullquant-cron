import { getLocale, getTranslations } from "next-intl/server"
import { ArrowLeft, FileText, FolderOpen, Headphones, PlaySquare } from "lucide-react"
import { Link } from "@/i18n/routing"
import { prisma } from "@/lib/prisma"
import { ConteudoForm, type ConteudoEditavel } from "@/components/membros/ConteudoForm"
import { SerieForm } from "@/components/membros/SerieForm"
import { BotaoApagar } from "@/components/membros/BotaoApagar"
import { SincronizarCanal } from "@/components/membros/SincronizarCanal"
import { apagarConteudo, apagarSerie } from "./actions"

export async function generateMetadata() {
  const t = await getTranslations("membrosAdmin")
  return { title: t("title"), robots: { index: false, follow: false } }
}

export const dynamic = "force-dynamic"

const ICONES = { VIDEO: PlaySquare, PODCAST: Headphones, ANALISE: FileText, DOSSIE: FolderOpen } as const

/** Só admins (ver admin/layout.tsx). Onde o Tiago publica tudo o que é da plataforma TCValue. */
export default async function AdminMembrosPage({ searchParams }: { searchParams: Promise<{ editar?: string; serie?: string }> }) {
  const [{ editar: editarId, serie: serieId }, t, locale] = await Promise.all([searchParams, getTranslations("membrosAdmin"), getLocale()])
  const [todos, series] = await Promise.all([
    lerTodos(),
    prisma.membroSerie.findMany({ orderBy: [{ ordem: "asc" }, { titulo: "asc" }], include: { _count: { select: { conteudos: true } } } }),
  ])
  const alvo = editarId ? todos.find((c) => c.id === editarId) : undefined
  const editar: ConteudoEditavel | undefined = alvo
    ? { ...alvo, publicadoEm: alvo.publicadoEm.toISOString(), avisado: !!alvo.avisoPrivadoEm }
    : undefined
  const serieAlvo = serieId ? series.find((s) => s.id === serieId) : undefined
  const data = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" })

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{editar ? t("titleEditar") : t("title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Link href="/membros" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent/60">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("voltar")}
        </Link>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ConteudoForm editar={editar} series={series.map((s) => ({ id: s.id, titulo: s.titulo }))} hoje={new Date().toISOString().slice(0, 10)} />

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">{t("canal.titulo")}</h2>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{t("canal.texto")}</p>
            <SincronizarCanal />
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">{t("series.tituloLista", { n: series.length })}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("series.ajuda")}</p>
            <ul className="mt-3 divide-y divide-border/60">
              {series.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <Link href={`/membros/series/${s.slug}`} className="font-medium hover:text-primary">{s.titulo}</Link>
                    <span className="block text-xs text-muted-foreground">{t("series.contagem", { n: s._count.conteudos, ordem: s.ordem })}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs">
                    <Link href={{ pathname: "/admin/membros", query: { serie: s.id } }} className="font-medium text-primary hover:underline">{t("lista.editar")}</Link>
                    <form action={apagarSerie}>
                      <input type="hidden" name="id" value={s.id} />
                      <BotaoApagar texto={t("lista.apagar")} pergunta={t("series.confirmar", { titulo: s.titulo })} />
                    </form>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-border/60 pt-4">
              <p className="mb-2 text-sm font-medium">{serieAlvo ? t("series.editarTitulo") : t("series.nova")}</p>
              <SerieForm editar={serieAlvo ? { id: serieAlvo.id, titulo: serieAlvo.titulo, descricao: serieAlvo.descricao, capaUrl: serieAlvo.capaUrl, ordem: serieAlvo.ordem } : undefined} />
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">{t("lista.titulo", { n: todos.length })}</h2>
            {todos.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{t("lista.vazio")}</p>
            ) : (
              <ul className="mt-3 divide-y divide-border/60">
                {todos.map((c) => {
                  const Icone = ICONES[c.tipo]
                  return (
                    <li key={c.id} className="flex items-start gap-3 py-3">
                      <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/membros/${c.id}`} className="line-clamp-2 text-sm font-medium hover:text-primary">{c.titulo}</Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {data.format(c.publicadoEm)}
                          {c.agendado && <> · {t("lista.agendado")}</>}
                          {c.publico && <> · {t("lista.publico")}</>}
                          {c.serie && <> · {c.serie.titulo}{c.episodio !== null && ` #${c.episodio}`}</>}
                          {c.ticker && <> · {c.ticker}</>}
                          {c.avisoPrivadoEm && <> · {t("lista.avisado")}</>}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-xs">
                          <Link href={{ pathname: "/admin/membros", query: { editar: c.id } }} className="font-medium text-primary hover:underline">
                            {t("lista.editar")}
                          </Link>
                          <form action={apagarConteudo}>
                            <input type="hidden" name="id" value={c.id} />
                            <BotaoApagar texto={t("lista.apagar")} pergunta={t("lista.confirmar", { titulo: c.titulo })} />
                          </form>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

/** Tudo, incluindo o agendado (data futura), marcado como tal. */
async function lerTodos() {
  const linhas = await prisma.membroConteudo.findMany({
    orderBy: { publicadoEm: "desc" },
    take: 300,
    include: { serie: { select: { titulo: true } } },
  })
  const agora = Date.now()
  return linhas.map((c) => ({ ...c, agendado: c.publicadoEm.getTime() > agora }))
}
