import { getTranslations } from "next-intl/server"
import { ListaConteudos } from "@/components/membros/ListaConteudos"

export async function generateMetadata() {
  const t = await getTranslations("membros")
  return { title: t("analises.titulo"), description: t("analises.subtitulo") }
}

export const dynamic = "force-dynamic"

export default function Page() {
  return <ListaConteudos tipo="ANALISE" />
}
