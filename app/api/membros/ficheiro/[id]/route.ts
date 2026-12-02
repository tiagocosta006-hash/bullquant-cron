import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUser } from "@/lib/supabase/server"
import { acessoMembros } from "@/lib/membros/acesso"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Abre o ficheiro (PDF) de um conteúdo da área de membros — só para membros.
 *
 * O endereço real nunca vai no HTML: a página liga para aqui, e aqui confirma-se
 * o acesso antes de redirecionar.
 *  - `storage:<caminho>` → ficheiro no bucket PRIVADO "membros" do Supabase:
 *    gera um link assinado que expira em 60 s.
 *  - `https://…` → link externo (Drive, etc.), redireciona tal e qual.
 */
export const dynamic = "force-dynamic"

const BUCKET = "membros"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const acesso = await acessoMembros(await getUser())
  if (!acesso.membro) {
    const destino = new URL(`/membros/${encodeURIComponent(id)}`, request.url)
    return NextResponse.redirect(destino, 303)
  }

  const c = await prisma.membroConteudo
    .findUnique({ where: { id }, select: { ficheiroUrl: true, publicadoEm: true } })
    .catch(() => null)
  if (!c?.ficheiroUrl || (c.publicadoEm > new Date() && !acesso.admin)) {
    return NextResponse.json({ error: "Ficheiro não encontrado" }, { status: 404 })
  }

  if (c.ficheiroUrl.startsWith("storage:")) {
    const caminho = c.ficheiroUrl.slice("storage:".length)
    const { data, error } = await createAdminClient().storage.from(BUCKET).createSignedUrl(caminho, 60)
    if (error || !data?.signedUrl) {
      console.error("[membros] link assinado falhou:", error?.message)
      return NextResponse.json({ error: "Ficheiro indisponível" }, { status: 502 })
    }
    return NextResponse.redirect(data.signedUrl, 303)
  }

  if (!c.ficheiroUrl.startsWith("https://")) return NextResponse.json({ error: "Ficheiro inválido" }, { status: 400 })
  return NextResponse.redirect(c.ficheiroUrl, 303)
}
