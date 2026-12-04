import { getLocale, getTranslations } from "next-intl/server"
import { ArrowRight, FileText } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { MODULOS_QUIZ, QUIZ_CONTEUDO_ID } from "@/lib/membros/quizEbook"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { MarcaModulo, ResumoProgresso } from "@/components/membros/QuizProgresso"

export async function generateMetadata() {
  const t = await getTranslations("membros.quiz")
  return { title: t("titulo"), description: t("subtitulo") }
}

export const dynamic = "force-dynamic"

/** Quiz do ebook: um módulo por capítulo. Só para membros (as perguntas são o conteúdo do ebook). */
export default async function QuizPage() {
  const [user, locale, t] = await Promise.all([getUser(), getLocale(), getTranslations("membros.quiz")])
  const acesso = await acessoMembros(user)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t("kicker")}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{t("titulo")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{t("subtitulo")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {acesso.membro && <ResumoProgresso slugs={MODULOS_QUIZ.map((m) => m.slug)} />}
          <Link href={`/membros/${QUIZ_CONTEUDO_ID}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            <FileText className="size-4" aria-hidden="true" />
            {t("abrirEbook")}
          </Link>
        </div>
      </header>

      {!acesso.membro ? (
        <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso="/membros/quiz" />
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2">
          {MODULOS_QUIZ.map((m) => (
            <li key={m.slug}>
              <Link
                href={`/membros/quiz/${m.slug}`}
                className="group flex h-full items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg font-bold tabular-nums text-primary">
                  {m.capitulo}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{m.titulo}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    {t("nPerguntas", { n: m.perguntas.length })}
                    <MarcaModulo slug={m.slug} />
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      )}

      <p className="border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">{t("aviso")}</p>
    </div>
  )
}
