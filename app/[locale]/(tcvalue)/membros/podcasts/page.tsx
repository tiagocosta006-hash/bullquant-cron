import { getLocale } from "next-intl/server"
import { redirect } from "@/i18n/routing"

/** Aba antiga: agora é um filtro da página Conteúdos (links antigos continuam a funcionar). */
export default async function Page() {
  redirect({ href: { pathname: "/membros/conteudos", query: { tipo: "podcasts" } }, locale: await getLocale() })
}
