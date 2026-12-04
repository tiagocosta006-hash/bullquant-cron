import { getTranslations } from "next-intl/server"
import { ListaConteudos, lerFiltro } from "@/components/membros/ListaConteudos"

export async function generateMetadata() {
  const t = await getTranslations("membros")
  return { title: t("conteudos.titulo"), description: t("conteudos.subtitulo") }
}

export const dynamic = "force-dynamic"

export default async function Page({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams
  return <ListaConteudos filtro={lerFiltro(tipo)} />
}
