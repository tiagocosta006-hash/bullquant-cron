import { getTranslations } from "next-intl/server"
import { ListaConteudos } from "@/components/membros/ListaConteudos"

export async function generateMetadata() {
  const t = await getTranslations("membros")
  return { title: t("podcasts.titulo"), description: t("podcasts.subtitulo") }
}

export const dynamic = "force-dynamic"

export default function Page() {
  return <ListaConteudos tipo="PODCAST" />
}
