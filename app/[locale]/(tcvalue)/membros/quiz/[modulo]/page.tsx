import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"
import { ArrowLeft } from "lucide-react"
import { Link } from "@/i18n/routing"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { MODULOS_QUIZ, moduloQuiz } from "@/lib/membros/quizEbook"
import { MembrosFechado } from "@/components/membros/MembrosFechado"
import { QuizModulo } from "@/components/membros/QuizModulo"

export async function generateMetadata({ params }: { params: Promise<{ modulo: string }> }) {
  const [{ modulo }, t] = await Promise.all([params, getTranslations("membros.quiz")])
  const m = moduloQuiz(modulo)
  return { title: m ? `${t("capitulo", { n: m.capitulo })} · ${m.titulo}` : t("titulo") }
}

export const dynamic = "force-dynamic"

export default async function ModuloPage({ params }: { params: Promise<{ modulo: string }> }) {
  const [{ modulo: slug }, user, locale, t] = await Promise.all([params, getUser(), getLocale(), getTranslations("membros.quiz")])
  const m = moduloQuiz(slug)
  if (!m) notFound()
  const acesso = await acessoMembros(user)
  const pos = MODULOS_QUIZ.indexOf(m)
  const proximo = MODULOS_QUIZ[pos + 1]

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/membros/quiz" className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("titulo")}
      </Link>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t("capitulo", { n: m.capitulo })}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{m.titulo}</h1>
      </header>

      {/* As perguntas só vão para o browser de quem é membro. */}
      {acesso.membro ? (
        <QuizModulo key={m.slug} modulo={m} seguinte={proximo ? { slug: proximo.slug, titulo: proximo.titulo } : null} />
      ) : (
        <MembrosFechado locale={locale} sessao={acesso.sessao} soPro={acesso.soPro} regresso={`/membros/quiz/${m.slug}`} />
      )}
    </div>
  )
}
