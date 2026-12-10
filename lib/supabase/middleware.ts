import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isDevUnlocked } from '@/lib/devAccess'
import { leitorValido, VIEWER_COOKIE } from '@/lib/mic/leitorEdge'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Com sessão de desenvolvimento configurada, NEM SE TENTA falar com o
  // Supabase. Apanhar o erro não chegava: com um cookie de sessão antigo no
  // browser, o cliente tenta RENOVAR o token — outro caminho, com trabalho em
  // segundo plano que escapa ao try/catch e deixa o pedido pendurado. O
  // resultado era uma página em branco eterna. Quem é o utilizador resolve-se
  // a seguir, no runtime Node (ver lib/supabase/server.ts).
  const sessaoDev = isDevUnlocked() && !!process.env.DEV_LOGIN_EMAIL

  let user = null
  if (!sessaoDev) {
    try {
      const res = await supabase.auth.getUser()
      user = res.data.user
    } catch {
      // Rede indisponível: segue como anónimo, as regras abaixo lidam com isso.
      user = null
    }
  }

  const { pathname } = request.nextUrl

  // next-intl usa localePrefix "as-needed": inglês (default) sem prefixo,
  // português com /pt. Os matchers abaixo comparam contra o caminho SEM
  // locale — sem isto, todo o gate falhava em silêncio para quem navega em
  // português (/pt/dashboard nunca batia com pathname === '/dashboard').
  //
  // Ambos os lados deste merge corrigiram o mesmo bug em paralelo; a lista
  // de locales do origin/main (en|pt|es|fr|de|it|zh|ja|nl) ficou reduzida a
  // en|pt porque as outras 7 línguas foram cortadas neste merge (ver
  // messages/*.json) — não há rotas /es|/fr|... para desprefixar.
  const path = pathname.replace(/^\/(en|pt)(?=\/|$)/, '') || '/'

  const isAuthRoute =
    path.startsWith('/login') ||
    path.startsWith('/register') ||
    path.startsWith('/forgot-password') ||
    path.startsWith('/reset-password') ||
    path.startsWith('/verify-email')

  // Filosofia: navegar é PÚBLICO (ver empresas, calculadora DCF, explorar,
  // dashboard, calendário…). Só as páginas PESSOAIS exigem sessão. Guardar
  // dados (posições, watchlist, cenários DCF) protege-se sempre na própria API
  // com 401 — isto é só o gate das PÁGINAS.
  // O /mic deixou de estar aqui: sem conta, a página pede o e-mail e mostra a
  // carteira em modo de leitura (ver app/[locale]/(app)/mic/page.tsx).
  const isPrivateRoute =
    path.startsWith('/portfolio') ||
    path.startsWith('/watchlist') ||
    path.startsWith('/settings')

  // Redirecionar utilizadores autenticados para fora das páginas de auth.
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  // Anónimos numa página pessoal vão para o login (com ?redirect para voltarem
  // ao sítio depois de entrar).
  // O middleware corre em Edge, onde não há Prisma — por isso a sessão de
  // desenvolvimento do getUser() (ver lib/supabase/server.ts) não é visível
  // aqui. Em dev, este funil deixa passar e é o getUser(), já no runtime Node,
  // que resolve quem é o utilizador. Em produção isDevUnlocked() é sempre
  // falso e a regra fica exatamente como estava.
  if (!user && isPrivateRoute && !isDevUnlocked()) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Guest funnel: o resto da app fica atrás de conta, exceto /stock/AAPL — a
  // demo viva usada no header/CTA "Espreitar sem conta" — e /dcf, que na
  // demo fica acessível mas TRANCADO à Apple (ver DcfCalculator `locked`
  // prop, forçado em app/(app)/dcf/page.tsx quando !user). Objetivo é
  // maximizar criação de contas, não deixar o anónimo passear pela app
  // inteira; por isso vai para /register (sem ?redirect — não é suposto
  // voltar a esta página depois de entrar, é suposto criar conta).
  // ⚠️ Checklist: qualquer rota nova em app/(app)/ nasce PÚBLICA por omissão
  // aqui — quem adicionar uma página tem de decidir explicitamente se entra
  // em isPrivateRoute (precisa de conta, com redirect de regresso) ou
  // isGuestOnlyRoute (bloqueada para anónimos, funil de aquisição).
  //
  // `/dcf` SAIU desta lista de propósito: o origin/main ainda bloqueava
  // anónimos aqui, mas a demo de /dcf passou a ficar acessível e TRANCADA à
  // Apple no próprio server component (ver `locked` em
  // app/(app)/dcf/page.tsx → DcfCalculator) — bloquear no middleware também
  // duplicava a regra e nunca deixava o anónimo ver a demo.
  const upperPath = path.toUpperCase()
  const isGuestOnlyRoute =
    path === '/dashboard' ||
    path.startsWith('/explore') ||
    path.startsWith('/calendar') ||
    path.startsWith('/compare') ||
    path.startsWith('/analytics') ||
    path.startsWith('/transcripts') ||
    (path.startsWith('/stock/') && upperPath !== '/STOCK/AAPL')

  // DEV_UNLOCK_PRO desbloqueia "login + plano Pro" (ver lib/devAccess.ts), mas
  // só era consultado DENTRO das páginas — o funil de guest continuava a
  // expulsar o anónimo daqui antes de a página sequer correr, deixando só a
  // /stock/AAPL inspecionável em desenvolvimento. isDevUnlocked() tem guard de
  // NODE_ENV: num build de produção é sempre false.
  // Quem deixou o e-mail (cookie de leitor, ver lib/mic/access.ts) navega
  // pela app como uma conta sem plano: as páginas abrem e o conteúdo pago
  // aparece desfocado com o cadeado (ProGate). /analytics é admin e fica fora.
  if (
    !user && isGuestOnlyRoute && !isDevUnlocked() &&
    !(!path.startsWith('/analytics') && await leitorValido(request.cookies.get(VIEWER_COOKIE)?.value))
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/pricing'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
