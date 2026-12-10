import { getUser } from "@/lib/supabase/server"
import { isPulseAdmin } from "@/lib/pulse/server"
import { lerContactos, lerFiltro } from "@/lib/admin/contactos"

/** GET /api/admin/contactos?origem=mic|todas — CSV dos inscritos. Só admins (404 para os outros). */
export async function GET(request: Request) {
  const user = await getUser()
  if (!user || !isPulseAdmin(user.email)) return new Response("Not found", { status: 404 })

  const origem = lerFiltro(new URL(request.url).searchParams.get("origem"))
  const linhas = await lerContactos(origem)
  // Aspas em todos os campos; um e-mail não deve começar por = + - @, mas
  // neutraliza-se na mesma para o Excel não o tratar como fórmula.
  const campo = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`
  const iso = (d: Date | null) => (d ? d.toISOString() : "")
  const csv = [
    ["email", "origem", "inscrito_em", "confirmado_em", "saiu_em"].join(","),
    ...linhas.map((l) => [campo(l.email), campo(l.source), iso(l.createdAt), iso(l.confirmedAt), iso(l.unsubscribedAt)].join(",")),
  ].join("\n")

  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inscritos-${origem}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  })
}
