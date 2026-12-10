import { getLocale, getTranslations } from "next-intl/server"
import { Download, Eye, Mail, UserMinus, Users } from "lucide-react"
import { Link } from "@/i18n/routing"
import { contarContactos, lerContactos, lerFiltro, visitasMic } from "@/lib/admin/contactos"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export async function generateMetadata() {
  const t = await getTranslations("contactosAdmin")
  return { title: t("title"), robots: { index: false, follow: false } }
}

export const dynamic = "force-dynamic"

const LIMITE = 500

/** Só admins (ver admin/layout.tsx). Inscritos de marketing e visitas à página do MIC. */
export default async function AdminContactosPage({ searchParams }: { searchParams: Promise<{ origem?: string }> }) {
  const [{ origem: rawOrigem }, t, locale] = await Promise.all([searchParams, getTranslations("contactosAdmin"), getLocale()])
  const origem = lerFiltro(rawOrigem)
  const [contactos, contagem, visitas] = await Promise.all([lerContactos(origem, LIMITE), contarContactos(origem), visitasMic()])
  const data = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Lisbon" })
  const dia = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" })
  const maxDia = Math.max(1, ...visitas.porDia.map((d) => d.pessoas))

  const cartoes = [
    { label: t("visitasHoje"), valor: visitas.hoje, icon: Eye },
    { label: t("visitas7"), valor: visitas.d7, icon: Eye },
    { label: t("visitas30"), valor: visitas.d30, icon: Eye },
    { label: t("inscritos"), valor: contagem.total, icon: Users },
    { label: t("ativos"), valor: contagem.ativos, icon: Mail },
    { label: t("sairam"), valor: contagem.sairam, icon: UserMinus },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label={t("origem")} className="flex rounded-lg border border-border p-0.5 text-sm">
            {(["mic", "todas"] as const).map((o) => (
              <Link key={o} href={{ pathname: "/admin/contactos", query: { origem: o } }}
                aria-current={o === origem ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 font-medium ${o === origem ? "bg-primary text-primary-foreground" : "hover:bg-accent/60"}`}>
                {t(o)}
              </Link>
            ))}
          </nav>
          <a href={`/api/admin/contactos?origem=${origem}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent/60">
            <Download className="size-4" aria-hidden="true" />{t("exportar")}
          </a>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cartoes.map(({ label, valor, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-border bg-card px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Icon className="size-3.5" aria-hidden="true" />{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{valor}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("porDia")}</h2>
        <ul className="mt-3 space-y-1.5">
          {visitas.porDia.map((d) => (
            <li key={d.dia.toISOString()} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 text-sm">
              <span className="text-muted-foreground">{dia.format(d.dia)}</span>
              <span className="h-2 rounded-full bg-primary/80" style={{ width: `${(d.pessoas / maxDia) * 100}%` }} />
              <span className="text-right tabular-nums">{d.pessoas}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">{t("notaVisitas")}</p>
      </section>

      <section className="rounded-2xl border border-border bg-card">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold">{t("inscritos")}</h2>
          {contagem.total > LIMITE && <p className="mt-1 text-xs text-muted-foreground">{t("mostrando", { n: LIMITE })}</p>}
        </div>
        {contactos.length ? (
          <Table>
            <TableHeader><TableRow>
              <TableHead className="pl-5">{t("email")}</TableHead>
              <TableHead>{t("origem")}</TableHead>
              <TableHead>{t("data")}</TableHead>
              <TableHead className="pr-5">{t("estado")}</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {contactos.map((c) => (
                <TableRow key={c.email}>
                  <TableCell className="pl-5 font-medium">{c.email}</TableCell>
                  <TableCell className="text-muted-foreground">{c.source}</TableCell>
                  <TableCell className="text-muted-foreground">{data.format(c.createdAt)}</TableCell>
                  <TableCell className="pr-5">
                    {c.unsubscribedAt ? <span className="text-bear">{t("estadoSaiu")}</span>
                      : c.confirmedAt ? <span className="text-bull">{t("estadoAtivo")}</span>
                      : <span className="text-muted-foreground">{t("estadoPorConfirmar")}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-5 pb-5 pt-2 text-sm text-muted-foreground">{t("vazio")}</p>}
      </section>
    </div>
  )
}
