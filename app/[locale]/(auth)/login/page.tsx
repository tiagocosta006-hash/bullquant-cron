import { Link } from '@/i18n/routing';
import { login, devLogin } from '../actions'
import { SubmitButton } from '@/components/auth/SubmitButton'
import { Input } from '@/components/ui/input'
import { getTranslations } from 'next-intl/server'
import { redirectPermitido } from '@/lib/membros/destino'
import { EntradaTCValue } from '@/components/tcvalue/EntradaTCValue'

// Botão de login dev: só em localhost (NODE_ENV=development) e com as
// credenciais DEV_LOGIN_* configuradas no .env.local.
const showDevLogin =
  process.env.NODE_ENV === 'development' &&
  !!process.env.DEV_LOGIN_EMAIL &&
  !!process.env.DEV_LOGIN_PASSWORD

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; error?: string; email?: string; redirect?: string }>
}) {
  const resolvedParams = await searchParams
  const pedido = redirectPermitido(resolvedParams.redirect)
  const mic = pedido === "/mic" || pedido === "/en/mic"
  const tcvalue = !!pedido && !mic
  const micText = await getTranslations("mic")
  const t = await getTranslations('login')

  return (
    <div className="flex flex-col">
      {tcvalue && <EntradaTCValue modo="login" />}
      <div className="sm:mx-auto sm:w-full sm:max-w-sm">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-foreground">
          {mic ? micText('loginTitle') : t('title')}
        </h2>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {mic ? micText('loginDescription') : t('subtitle')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-sm">
        <form className="space-y-6" action={login}>
          {pedido && <input type="hidden" name="redirect" value={pedido} />}
          <div>
            <label htmlFor="email" className="block text-sm font-medium leading-6 text-foreground mb-2">
              {t('emailLabel')}
            </label>
            <div className="mt-2">
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder={t('emailPlaceholder')}
                defaultValue={resolvedParams.email}
              />
            </div>
          </div>

          <div>
            <div className="flex flex-col space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium leading-6 text-foreground">
                  {t('passwordLabel')}
                </label>
                <Link href="/forgot-password" className="text-xs text-primary hover:underline font-medium">
                  {t('forgotPasswordLink')}
                </Link>
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
              />
            </div>
          </div>

          {resolvedParams.error && (
            <div className="text-sm text-center text-destructive p-3 bg-destructive/10 rounded-md font-medium">
              {resolvedParams.error}
            </div>
          )}

          {resolvedParams.message && (
            <div className="text-sm text-center text-bull p-3 bg-bull/10 rounded-md font-medium">
              {resolvedParams.message}
            </div>
          )}

          <div>
            <SubmitButton 
              label={t('submitButton')} 
              loadingLabel={t('submitLoading')} 
              className="w-full text-md h-11 font-bold" 
            />
          </div>
        </form>

        {showDevLogin && (
          <form action={devLogin} className="mt-4">
            <SubmitButton
              label={t('devLoginButton')}
              loadingLabel={t('devLoginLoading')}
              className="w-full h-10 border border-dashed border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 font-semibold"
            />
          </form>
        )}

        <p className="mt-10 text-center text-sm text-muted-foreground">
          {t('noAccount')}{' '}
          <Link href={tcvalue ? { pathname: "/register", query: { plano: "comunidade", destino: "membros" } } : "/register"} className="font-semibold leading-6 text-primary hover:text-primary/80">
            {t('registerLink')}
          </Link>
        </p>
      </div>
    </div>
  )
}
