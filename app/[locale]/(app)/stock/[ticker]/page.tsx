import { tipoFinanceira } from "@/lib/fmp/mapear";
import { cache } from 'react'
import dynamic from 'next/dynamic'
import { eTickerDemo } from '@/lib/api/acessoPro'
import { EmpresaDaSemanaForm } from '@/components/marketing/EmpresaDaSemanaForm'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { cotacao } from '@/lib/fmp/mercado'
import { resultadosDe } from '@/lib/fmp/calendario'
import { analistas as carregarAnalistas } from '@/lib/fmp/estimativas'
import { AnalystConsensus } from '@/components/stock/AnalystConsensus'
import { getUser } from '@/lib/supabase/server'
import { StockHeader } from '@/components/stock/StockHeader'
import { AvisoAnaliseEmpresa } from '@/components/membros/AvisoAnaliseEmpresa'
import { StockSnapshot } from '@/components/stock/StockSnapshot'
import { trimestresAtuais } from '@/lib/finance/trimestres'
const StockPriceChart = dynamic(() => import('@/components/stock/StockPriceChart').then(mod => mod.StockPriceChart))
import { SavedValuations, type SerializedDcfAnalysis } from '@/components/stock/SavedValuations'
const FinancialsEngine = dynamic(() => import('@/components/stock/FinancialsEngine').then(mod => mod.FinancialsEngine))
import { InsiderActivity } from '@/components/stock/InsiderActivity'
import { getCurrencySymbol } from '@/lib/finance/format'
import { isDevUnlocked } from '@/lib/devAccess'
import { BRAND } from '@/lib/brand'

import { LatestResults } from '@/components/stock/LatestResults'
import { CompanyProfile } from '@/components/stock/CompanyProfile'
import { StockNews } from '@/components/stock/StockNews'
import { ManagementTeam } from '@/components/stock/ManagementTeam'
import { AiAnalysisLoading } from '@/components/stock/AiAnalysisLoading'
const StockAnalyst = dynamic(() => import('@/components/stock/StockAnalyst').then(mod => mod.StockAnalyst), {
  loading: () => <AiAnalysisLoading checking className="mt-4" />,
})
import { StockTabs } from '@/components/stock/StockTabs'
const ValuationMultiples = dynamic(() => import('@/components/stock/ValuationMultiples').then(mod => mod.ValuationMultiples))
const PriceVsEarnings = dynamic(() => import('@/components/stock/PriceVsEarnings').then(mod => mod.PriceVsEarnings))
import { ShareStockModal } from '@/components/stock/ShareStockModal'
import { SimilarCompanies } from '@/components/stock/SimilarCompanies'
import { StockShareProvider } from '@/components/stock/StockShareContext'
import { ProGate } from '@/components/ui/ProGate'

// Os campos que o StockSnapshot lê (sumMetric/instant) e os do período, que a
// página usa para o overlay preliminar e o trimestre dos resultados.
const CAMPOS_SNAPSHOT = {
  periodType: true, fiscalYear: true, fiscalQuarter: true, periodEnd: true,
  revenue: true, grossProfit: true, operatingIncome: true, netIncome: true, ebitda: true,
  dividendPerShare: true, operatingCashFlow: true, freeCashFlow: true,
  cash: true, sharesOutstanding: true, totalAssets: true, totalDebt: true, totalEquity: true,
  grossMargin: true, operatingMargin: true, netMargin: true,
} satisfies Prisma.FundamentalSelect

// Partilhado entre generateMetadata e a página (React.cache = 1 query por pedido,
// em vez de 2 findUnique idênticos).
const getCompany = cache(async (ticker: string) =>
  prisma.company.findUnique({
    where: { ticker: ticker.toUpperCase() },
  })
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ticker: string }>
}): Promise<Metadata> {
  const resolvedParams = await params
  const { ticker } = resolvedParams

  const company = await getCompany(ticker)

  if (!company) {
    return {
      title: `Empresa não encontrada | ${BRAND.name}`,
    }
  }

  const title = `${company.name} (${company.ticker}): Cotação, Análise Fundamental e Calculadora DCF | ${BRAND.name}`
  const description = `Consulte a cotação da ${company.name} (${company.ticker}), demonstrações financeiras de 10 anos, calculadora DCF e análise de IA do setor ${company.sector || 'financeiro'}.`

  const ogImageUrl = `${BRAND.siteUrl}/api/og/stock/${company.ticker}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${company.name} (${company.ticker}) — Análise Fundamental | ${BRAND.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    }
  }
}


export default async function StockPage({
  params,
}: {
  params: Promise<{ ticker: string }>
}) {
  const resolvedParams = await params
  const { ticker } = resolvedParams
  const t = await getTranslations('stock')

  // LEVEL 1: Fetch company and auth user in parallel
  const [company, user] = await Promise.all([
    getCompany(ticker),
    getUser(),
  ])

  // If company doesn't exist in our DB, 404
  // Uma empresa retirada (isActive = false) é tratada como inexistente: já não
  // aparece na pesquisa nem no screener, mas sem isto um link antigo continuava
  // a abrir a página com os dados congelados que motivaram a retirada.
  if (!company || !company.isActive) {
    notFound()
  }

  // LEVEL 2: Fetch all dependent data in parallel
  const [
    dbUser,
    rawDcfs,
    latestFundamentals,
    historicalAnnual,
    latestAnnual,
    latestPrice,
    latestEarnings,
    similarCompanies
  ] = await Promise.all([
    // 1. User PRO plan
    user ? prisma.user.findUnique({ where: { id: user.id } }) : Promise.resolve(null),
    
    // 2. Saved DCFs
    user ? prisma.dcfAnalysis.findMany({
      where: { companyId: company.id, userId: user.id },
      orderBy: { createdAt: 'desc' },
    }) : Promise.resolve([]),
    
    // 3. Latest Quarterly Fundamentals (TTM) — só os campos do Snapshot (egress do
    // Supabase: as linhas inteiras traziam os três JSON de segmentos, ~4× mais bytes).
    prisma.fundamental.findMany({
      where: { companyId: company.id, periodType: 'QUARTERLY' },
      orderBy: { periodEnd: 'desc' },
      take: 4,
      select: CAMPOS_SNAPSHOT,
    }),
    
    // 4. Historical Annual Fundamentals — moeda/ano para os analistas, receita e
    // segmentos para o separador Análise.
    prisma.fundamental.findMany({
      where: { companyId: company.id, periodType: 'ANNUAL' },
      orderBy: { fiscalYear: 'desc' },
      take: 10,
      select: { fiscalYear: true, periodEnd: true, reportedCurrency: true, revenue: true, revenueSegments: true },
    }),

    // 5. Fallback Latest Annual (if quarters are missing)
    prisma.fundamental.findFirst({
      where: { companyId: company.id, periodType: 'ANNUAL' },
      orderBy: { periodEnd: 'desc' },
      select: CAMPOS_SNAPSHOT,
    }),

    // 7. Cotação atual — da FMP, não da tabela `prices` (ver lib/fmp/mercado.ts)
    cotacao(company.ticker),

    // Último resultado já reportado — da Finnhub (lib/fmp/calendario.ts).
    resultadosDe(company.ticker).then(rs => rs.find(r => r.epsActual != null) ?? null),

    // 8. Peers — mesma INDÚSTRIA (peers reais); fallback para o setor só quando
    // a industry não está preenchida. Ordem determinística por ticker.
    prisma.company.findMany({
      where: {
        isActive: true,
        ticker: { not: { startsWith: '^' } },
        id: { not: company.id },
        ...(company.industry
          ? { industry: company.industry }
          : { sector: company.sector }),
      },
      take: 4,
      orderBy: { ticker: 'asc' },
      select: { ticker: true, name: true, logoUrl: true }
    })
  ])

  // Consenso de analistas (FMP, cache de 12h). Depende do último anual para
  // a moeda de reporte e para casar os anos fiscais; uma falha da FMP não
  // pode deitar a página abaixo — fica tudo N/A.
  const ultimoAnual = historicalAnnual[0] ?? null
  const dadosAnalistas = company.exchange === 'MACRO' ? null : await carregarAnalistas(
    company.ticker,
    ultimoAnual?.reportedCurrency ?? 'USD',
    ultimoAnual ? { fiscalYear: ultimoAnual.fiscalYear, periodEnd: ultimoAnual.periodEnd } : null,
  ).catch((e) => {
    console.error(`[analistas] ${company.ticker}:`, e)
    return null
  })

  // DEV_UNLOCK_PRO no .env.local abre o conteúdo gated em desenvolvimento;
  // em produção isDevUnlocked() é sempre false (ver lib/devAccess.ts).
  const devUnlocked = isDevUnlocked()
  const isPro = dbUser?.plan === 'PRO' || devUnlocked
  const isLoggedIn = !!user || devUnlocked
  // Uma conta gratuita vê EXACTAMENTE o que vê quem não faz login: só o
  // ticker da demo. Antes via os fundamentais completos das sete grandes —
  // Apple, Microsoft, Nvidia, Amazon, Google, Meta e Tesla — e isso fazia do
  // registo um atalho para conteúdo pago: bastava criar conta para ter sete
  // das empresas mais procuradas por inteiro.
  //
  // A lista vive em lib/demoPublica: a API que serve estes dados aplica a
  // mesma regra, e com ela declarada só aqui ficava livre de a contradizer —
  // foi assim que o conteúdo pago acabou aberto da primeira vez.
  const eDemo = eTickerDemo(company.ticker)
  
  const canViewFinancials = isPro || eDemo
  const canViewProTabs = isPro

  // Overlay preliminar: revenue/EPS já reportados (earnings) que ainda não estão
  // nos fundamentais oficiais (10-Q). Mostra-se como barra provisória no gráfico
  // trimestral e desaparece sozinho quando o filing chega. Só quando o report é
  // de um trimestre mais recente do que o último fundamental (>55 dias entre o
  // fim do último trimestre conhecido e a data do report = há trimestre por reportar).
  const latestQuarterly = latestFundamentals[0]
  let preliminaryQuarter:
    | { fiscalYear: number; fiscalQuarter: number; revenue: number | null; epsDiluted: number | null }
    | null = null
  if (
    latestEarnings?.revenueActual != null &&
    latestQuarterly?.periodEnd &&
    latestQuarterly.fiscalQuarter != null &&
    (new Date(latestEarnings.date + 'T00:00:00Z').getTime() - latestQuarterly.periodEnd.getTime()) / 86_400_000 > 55
  ) {
    const q = latestQuarterly.fiscalQuarter
    preliminaryQuarter = {
      fiscalYear: q === 4 ? latestQuarterly.fiscalYear + 1 : latestQuarterly.fiscalYear,
      fiscalQuarter: q === 4 ? 1 : q + 1,
      revenue: Number(latestEarnings.revenueActual),
      epsDiluted: latestEarnings.epsActual != null ? Number(latestEarnings.epsActual) : null,
    }
  }

  // A FMP não diz a que trimestre fiscal pertence um anúncio. Descobre-se
  // pelos nossos fundamentais: é o trimestre cujo fecho foi até ~100 dias
  // antes. Sem esse trimestre na base (ainda não há 10-Q), é o seguinte ao
  // último conhecido — a mesma regra do overlay preliminar acima.
  let periodoResultados: { fiscalYear: number; fiscalQuarter: number } | null = null
  if (latestEarnings) {
    const dataAnuncio = new Date(latestEarnings.date + 'T00:00:00Z').getTime()
    const trimestre = latestFundamentals.find(f =>
      f.fiscalQuarter != null &&
      f.periodEnd.getTime() < dataAnuncio &&
      dataAnuncio - f.periodEnd.getTime() <= 100 * 86_400_000
    )
    if (trimestre?.fiscalQuarter != null) {
      periodoResultados = { fiscalYear: trimestre.fiscalYear, fiscalQuarter: trimestre.fiscalQuarter }
    } else if (preliminaryQuarter) {
      periodoResultados = { fiscalYear: preliminaryQuarter.fiscalYear, fiscalQuarter: preliminaryQuarter.fiscalQuarter }
    }
  }

  const serializedDcfs: SerializedDcfAnalysis[] = rawDcfs.map(dcf => ({
    id: dcf.id,
    label: dcf.label,
    fairValue: Number(dcf.fairValue),
    priceAtSave: dcf.priceAtSave ? Number(dcf.priceAtSave) : null,
    marginOfSafety: dcf.marginOfSafety ? Number(dcf.marginOfSafety) : null,
    createdAt: dcf.createdAt.toISOString(),
    wacc: Number(dcf.wacc),
    growthStage1: Number(dcf.growthStage1),
    terminalGrowth: Number(dcf.terminalGrowth),
  }))

  // 4 trimestres atuais → TTM; senão o último anual (20-F sem trimestres na
  // SEC, ou trimestres mais velhos que o anual — lib/finance/trimestres.ts).
  let fundamentalsToPass = trimestresAtuais(latestFundamentals, latestAnnual)
  if (fundamentalsToPass.length < 4) {
    fundamentalsToPass = latestAnnual ? [latestAnnual] : []
  }

  const currencySymbol = getCurrencySymbol(company.currency)

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Corporation",
        "name": company.name,
        "tickerSymbol": company.ticker,
        "exchange": company.exchange,
        "url": `${BRAND.siteUrl}/stock/${company.ticker}`,
        ...(company.logoUrl && { "logo": company.logoUrl }),
        ...(company.website && { "sameAs": company.website }),
        ...(company.description && { "description": company.description })
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": BRAND.name,
            "item": BRAND.siteUrl
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Explorar Ações",
            "item": `${BRAND.siteUrl}/explore`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": company.ticker,
            "item": `${BRAND.siteUrl}/stock/${company.ticker}`
          }
        ]
      }
    ]
  }

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Header fixo da empresa (info + preço Finnhub ao vivo com fallback SSR) */}
      <StockHeader 
        company={{
          ticker: company.ticker,
          name: company.name,
          exchange: company.exchange,
          logoUrl: company.logoUrl,
          currency: company.currency
        }}
        initialPriceData={latestPrice ? {
          currentPrice: latestPrice.price,
          change: latestPrice.change ?? 0,
          changePercent: latestPrice.changePercentage ?? 0,
        } : null}
        shareComponent={
          <ShareStockModal
            ticker={company.ticker}
            companyName={company.name}
          />
        }
      />

      {/* Conteúdos do Tiago para membros sobre esta empresa (só aparece se houver) */}
      <AvisoAnaliseEmpresa ticker={company.ticker} />

      {/* Identidade da empresa para os cartões de partilha dos gráficos */}
      <StockShareProvider company={{
        ticker: company.ticker,
        name: company.name,
        exchange: company.exchange,
        logoUrl: company.logoUrl,
        currency: company.currency,
      }}>
      {/* Conteúdo organizado por intenção, não por scroll infinito */}
      <StockTabs
        isEtf={company.exchange === 'MACRO'}
        hasPro={isPro}
        overview={
          <>
            {latestEarnings && periodoResultados && (
              <LatestResults
                fiscalYear={periodoResultados.fiscalYear}
                fiscalQuarter={periodoResultados.fiscalQuarter}
                date={latestEarnings.date}
                epsEstimate={latestEarnings.epsEstimate !== null ? Number(latestEarnings.epsEstimate) : null}
                epsActual={latestEarnings.epsActual !== null ? Number(latestEarnings.epsActual) : null}
                revenueEstimate={latestEarnings.revenueEstimate !== null ? Number(latestEarnings.revenueEstimate) : null}
                revenueActual={latestEarnings.revenueActual !== null ? Number(latestEarnings.revenueActual) : null}
                currencySymbol={currencySymbol}
              />
            )}
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-4 text-foreground">{t('snapshotTitle')}</h2>
              <StockSnapshot 
                ticker={company.ticker} 
                fundamentals={JSON.parse(JSON.stringify(fundamentalsToPass))} 
                currencySymbol={currencySymbol}
                initialPrice={latestPrice ? latestPrice.price : null}
                forward={dadosAnalistas?.ntm && dadosAnalistas.ltm
                  ? { ntm: dadosAnalistas.ntm, ltm: dadosAnalistas.ltm, analistas: dadosAnalistas.analistasEps }
                  : null}
              />
            </div>
            {/* Preço-alvo e recomendações: conteúdo PRO (ou a demo pública). */}
            {canViewFinancials && dadosAnalistas && (
              <AnalystConsensus
                alvo={dadosAnalistas.alvo}
                recomendacoes={dadosAnalistas.recomendacoes}
                preco={latestPrice ? latestPrice.price : null}
                currencySymbol={currencySymbol}
              />
            )}
            <StockPriceChart ticker={company.ticker} currencySymbol={currencySymbol} />
            <CompanyProfile company={company} />
            {/* Anónimo na demo da Apple: quem ainda não quer pagar deixa o e-mail. */}
            {!isLoggedIn && eDemo && <EmpresaDaSemanaForm origem="stock-aapl" className="mt-6" />}
          </>
        }
        financials={
          company.exchange !== 'MACRO' && (
            <div className="relative min-h-[400px]">
              {!canViewFinancials && <ProGate isPro={isPro} isLoggedIn={isLoggedIn} ticker={company.ticker} />}
              <div className={!canViewFinancials ? "pointer-events-none select-none" : ""}>
                <FinancialsEngine ticker={company.ticker} sector={company.sector} banco={tipoFinanceira(company.sector, company.industry, company.ticker) !== null} currencySymbol={currencySymbol} preliminary={preliminaryQuarter} estimativas={canViewFinancials ? dadosAnalistas?.anuais ?? [] : []} />
              </div>
            </div>
          )
        }
        analista={
          company.exchange !== 'MACRO' && (
            <div className="relative min-h-[400px]">
              {!canViewProTabs && <ProGate isPro={isPro} isLoggedIn={isLoggedIn} ticker={company.ticker} />}
              <div className={!canViewProTabs ? "pointer-events-none select-none" : ""}>
                <StockAnalyst
                  ticker={company.ticker}
                  fundamentals={canViewProTabs ? JSON.parse(JSON.stringify(historicalAnnual)) : []}
                  isPro={isPro}
                  isLoggedIn={isLoggedIn}
                  currencySymbol={currencySymbol}
                />
              </div>
            </div>
          )
        }
        valuation={
          company.exchange !== 'MACRO' && (
            <div className="relative min-h-[400px]">
              {!canViewProTabs && <ProGate isPro={isPro} isLoggedIn={isLoggedIn} ticker={company.ticker} />}
              <div className={!canViewProTabs ? "pointer-events-none select-none space-y-6" : "space-y-6"}>
                <ValuationMultiples ticker={company.ticker} isPro={isPro} isLoggedIn={isLoggedIn} />
                <PriceVsEarnings ticker={company.ticker} isPro={isPro} isLoggedIn={isLoggedIn} currencySymbol={currencySymbol} />
                {serializedDcfs.length > 0 ? (
                  <SavedValuations
                    analyses={serializedDcfs}
                    ticker={company.ticker}
                    currency={currencySymbol}
                  />
                ) : (
                  <div className="glass rounded-2xl p-8 text-center">
                    <p className="text-sm text-muted-foreground">{t('tabs.valuationEmpty')}</p>
                    <a href={`/dcf?ticker=${company.ticker}`} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
                      {t('tabs.valuationCta')}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )
        }
        company={
          company.exchange !== 'MACRO' && (
            <div className="relative min-h-[400px]">
              {!canViewProTabs && <ProGate isPro={isPro} isLoggedIn={isLoggedIn} ticker={company.ticker} />}
              <div className={!canViewProTabs ? "pointer-events-none select-none space-y-6" : "space-y-6"}>
                <ManagementTeam ticker={company.ticker} />
                <InsiderActivity ticker={company.ticker} currencySymbol={currencySymbol} />
              </div>
            </div>
          )
        }
        news={<StockNews ticker={company.ticker} />}
      />
      </StockShareProvider>

      {company.exchange !== 'MACRO' && similarCompanies.length > 0 && (
        <div className="mt-8">
          <SimilarCompanies companies={similarCompanies} baseTicker={company.ticker} group={company.industry ?? company.sector ?? ''} />
        </div>
      )}
    </div>
  )
}
