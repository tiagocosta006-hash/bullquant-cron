import { prisma } from "@/lib/prisma"
import { acessoCarteira, type AcessoCarteira } from "@/lib/carteira/acesso"

/**
 * A área de membros usa EXATAMENTE a mesma regra da carteira (lib/carteira/acesso.ts):
 * membro = admin, ou PRO que não veio do "BullValue PRO" sozinho.
 * Uma regra só — se mudar lá, muda aqui.
 */
export type AcessoMembros = AcessoCarteira & { soPro: boolean }

export async function acessoMembros(user: { id: string; email?: string | null } | null): Promise<AcessoMembros> {
  const acesso = await acessoCarteira(user)
  if (!user || acesso.membro) return { ...acesso, soPro: false }
  const conta = await prisma.user.findUnique({ where: { id: user.id }, select: { plan: true } }).catch(() => null)
  return { ...acesso, soPro: conta?.plan === "PRO" }
}
