import { prisma } from "@/lib/prisma"
import { PLANOS } from "@/lib/planos"
import { isPulseAdmin } from "@/lib/pulse/server"

/**
 * Quem vê a Carteira do Tiago por inteiro.
 *
 *  - admins (ANALYTICS_ADMIN_EMAILS) — o próprio Tiago e a equipa;
 *  - contas PRO, EXCETO as que vêm do produto "BullValue PRO" sozinho (7 €),
 *    que é só a plataforma. A carteira faz parte do grupo (TCosta Group).
 *    Contas PRO dadas à mão (sem produto da Whop) contam como membros.
 *
 * Toda a gente vê a página — anónimos e contas gratuitas veem-na tapada.
 */
export type AcessoCarteira = { membro: boolean; admin: boolean; sessao: boolean }

export async function acessoCarteira(user: { id: string; email?: string | null } | null): Promise<AcessoCarteira> {
  if (!user) return { membro: false, admin: false, sessao: false }
  const admin = isPulseAdmin(user.email)
  if (admin) return { membro: true, admin, sessao: true }

  const conta = await prisma.user
    .findUnique({ where: { id: user.id }, select: { plan: true, whopProductId: true } })
    .catch(() => null)
  const membro = conta?.plan === "PRO" && conta.whopProductId !== PLANOS.pro.whopProduto
  return { membro, admin, sessao: true }
}
