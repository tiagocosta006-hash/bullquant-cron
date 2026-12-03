"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowUpRight, LogIn, PenLine } from "lucide-react"
import { Link, usePathname } from "@/i18n/routing"

/**
 * Cabeçalho da plataforma TCValue. Transparente no topo e sólido ao descer
 * (como num serviço de streaming). À direita, sempre: voltar à BullValue e ir
 * ao site do Tiago — o membro nunca fica "preso" aqui.
 */
export function TCValueHeader({
  iniciais,
  sessao,
  admin,
  siteTiago,
}: {
  iniciais: string | null
  sessao: boolean
  admin: boolean
  siteTiago: string
}) {
  const t = useTranslations("tcvalue")
  const pathname = usePathname()
  const [solido, setSolido] = useState(false)

  useEffect(() => {
    const onScroll = () => setSolido(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const nav = [
    { href: "/membros", label: t("nav.inicio"), ativo: pathname === "/membros" || pathname.startsWith("/membros/series") },
    { href: "/membros/videos", label: t("nav.videos"), ativo: pathname.startsWith("/membros/videos") },
    { href: "/membros/podcasts", label: t("nav.podcasts"), ativo: pathname.startsWith("/membros/podcasts") },
    { href: "/membros/analises", label: t("nav.analises"), ativo: pathname.startsWith("/membros/analises") },
    { href: "/membros/carteira", label: t("nav.carteira"), ativo: pathname.startsWith("/membros/carteira") },
  ] as const

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solido ? "border-b border-white/5 bg-[#0a0b0e]/95 backdrop-blur" : "bg-gradient-to-b from-black/80 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-4 md:px-8">
        <Link href="/membros" className="flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("marcaAria")}>
          {/* Logo do TC Value Group (versão horizontal a branco, feita a partir do logo original). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/membros/marca/tcvalue-group-branco.webp" alt="" width={273} height={96} className="h-10 w-auto" />
          <span className="hidden text-xs font-medium text-white/50 lg:inline">{t("porTiago")}</span>
        </Link>

        <nav aria-label={t("nav.aria")} className="hidden items-center gap-5 md:flex">
          {nav.map(({ href, label, ativo }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo ? "page" : undefined}
              className={`text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                ativo ? "font-semibold text-white" : "text-white/65 hover:text-white"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {admin && (
            <Link
              href="/admin/membros"
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              <PenLine className="size-4" aria-hidden="true" />
              {t("publicar")}
            </Link>
          )}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.svg" alt="" className="size-4" />
            <span className="hidden sm:inline">BullValue</span>
          </Link>
          <a
            href={siteTiago}
            className="hidden items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            {t("siteTiago")}
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          {sessao ? (
            <Link
              href="/settings"
              title={t("conta")}
              className="ml-1 flex size-8 items-center justify-center rounded-md bg-white/10 text-xs font-bold text-white hover:bg-white/20"
            >
              {iniciais ?? "·"}
            </Link>
          ) : (
            <Link
              href={{ pathname: "/login", query: { redirect: pathname } }}
              className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary/85"
            >
              <LogIn className="size-4" aria-hidden="true" />
              {t("entrar")}
            </Link>
          )}
        </div>
      </div>

      {/* Telemóvel: a navegação desce para uma segunda linha que desliza. */}
      <nav aria-label={t("nav.aria")} style={{ scrollbarWidth: "none" }} className="flex gap-5 overflow-x-auto px-4 pb-2.5 md:hidden [&::-webkit-scrollbar]:hidden">
        {nav.map(({ href, label, ativo }) => (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`shrink-0 text-sm ${ativo ? "font-semibold text-white" : "text-white/65"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
