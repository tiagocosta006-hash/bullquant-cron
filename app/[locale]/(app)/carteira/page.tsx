import { redirect } from "@/i18n/routing"
import { getLocale } from "next-intl/server"

/**
 * A carteira mudou-se para a plataforma do TCValue (/membros/carteira).
 * Este endereço fica para os links antigos (Discord, partilhas, favoritos).
 */
export default async function CarteiraAntiga({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const [{ ver }, locale] = await Promise.all([searchParams, getLocale()])
  redirect({ href: ver ? { pathname: "/membros/carteira", query: { ver } } : "/membros/carteira", locale })
}
