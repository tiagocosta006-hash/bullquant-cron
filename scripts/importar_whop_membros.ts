/**
 * Importa para a plataforma TCValue (/membros) o conteúdo que estava na Whop
 * do TC Value Group e os vídeos e lives PÚBLICOS do canal do YouTube
 * (levantado a 2/12/2026 pela API da Whop e pelo YouTube).
 *
 * Idempotente: séries por `slug`, conteúdos por `id` fixo ("whop_<lição>"),
 * por isso pode correr-se mais do que uma vez sem duplicar.
 *
 * O que ainda não tem ficheiro (2 vídeos alojados na Whop, 2 PDFs) entra
 * AGENDADO para 2099: fica escondido dos membros e aparece no /admin/membros
 * marcado "agendado". Quando houver link/PDF, edita-se lá e põe-se a data.
 *
 * Correr:  DATABASE_URL=... npx tsx scripts/importar_whop_membros.ts
 */
import { PrismaClient, type MembroConteudoTipo } from "@prisma/client"

const prisma = new PrismaClient()
const ESCONDIDO = new Date("2099-01-01T08:00:00Z")
const dia = (d: string) => new Date(`${d}T08:00:00Z`)

const SERIES = [
  { slug: "comeca-aqui", titulo: "Começa aqui", ordem: 0, descricao: "Conhece o TC Value Group: o que é, para quem é e como tirar partido de tudo o que está aqui dentro." },
  { slug: "mercado-na-estrada", titulo: "Mercado na Estrada", ordem: 1, descricao: "Mini podcast gravado no carro: aproveito o tempo parado no trânsito para refletir sobre os mercados financeiros e a economia." },
  { slug: "a-minha-jornada", titulo: "A Minha Jornada nos Investimentos", ordem: 2, descricao: "A minha carteira por dentro: o que tenho, porque comprei cada empresa e como a vou acompanhando." },
  { slug: "lives", titulo: "Lives", ordem: 3, descricao: "As gravações das lives do grupo, com as perguntas da comunidade." },
] as const

type Item = {
  id: string
  serie?: (typeof SERIES)[number]["slug"]
  episodio?: number
  tipo: MembroConteudoTipo
  titulo: string
  resumo: string
  youtubeId?: string
  duracaoSeg?: number
  ticker?: string
  /** Vídeo público no canal: toda a gente o vê na plataforma. */
  publico?: boolean
  publicadoEm: Date
}

const ITENS: Item[] = [
  {
    id: "whop_lesn_jsL88Xm0XCiRg", serie: "comeca-aqui", episodio: 1, tipo: "VIDEO",
    titulo: "O que é o TC Value Group (e para quem é)",
    resumo: "O que é o projeto, como trabalho as análises e o que está incluído para quem entra.",
    youtubeId: "GuHs48o5o88", duracaoSeg: 873, publicadoEm: dia("2026-09-13"),
  },
  {
    id: "whop_lesn_qka1liULYncn0", serie: "mercado-na-estrada", episodio: 0, tipo: "PODCAST",
    titulo: "A decisão das taxas de juro e a volatilidade de curto prazo como oportunidade",
    resumo: "Uma reflexão sobre as mudanças recentes nas taxas de juro e sobre a forma como a volatilidade mexe com os mercados.",
    youtubeId: "eB1hYzW7SyU", duracaoSeg: 298, publicadoEm: dia("2026-09-16"),
  },
  {
    id: "whop_lesn_f3jK4LWcLdAad", serie: "mercado-na-estrada", episodio: 1, tipo: "PODCAST",
    titulo: "IA, software e a minha posição na Dassault",
    resumo: "O impacto da inteligência artificial e a evolução do setor de software, com notas sobre a minha posição na Dassault Systèmes.",
    youtubeId: "Wd2zQ-pFZDE", duracaoSeg: 461, ticker: "DSY", publicadoEm: dia("2026-09-19"),
  },
  {
    id: "whop_lesn_ZbbWHK11ePuuO", serie: "mercado-na-estrada", episodio: 2, tipo: "PODCAST",
    titulo: "As carteiras de risco na nossa comunidade: convicção ou especulação?",
    resumo: "As carteiras mais especulativas que vejo na comunidade e porque é que ter convicção não é o mesmo que apostar num casino.",
    youtubeId: "GdcbUrClFPs", duracaoSeg: 454, publicadoEm: dia("2026-09-27"),
  },
  {
    id: "whop_lesn_gA40wMoFHxQ0Y", serie: "a-minha-jornada", episodio: 0, tipo: "VIDEO",
    titulo: "O meu portfólio de ações aos 19 anos",
    resumo: "Abro o jogo com total transparência: a minha carteira, a evolução até aqui e o objetivo de passar os 10 000 dólares.",
    youtubeId: "6rsJ7ROcY2Q", duracaoSeg: 995, publicadoEm: dia("2026-09-22"),
  },
  {
    // Na Whop estava alojado lá (Mux), mas é o mesmo vídeo que está público no
    // canal (10:37 vs 10:38): usa-se o link público.
    id: "whop_lesn_UVNGG8inlSguS", serie: "a-minha-jornada", episodio: 1, tipo: "VIDEO",
    titulo: "Porque investi na MSCI?",
    resumo: "Se tens um ETF do MSCI World, estás a pagar esta empresa todos os anos. Porque é que a MSCI entrou na minha carteira.",
    youtubeId: "Da8eYCz92iA", duracaoSeg: 638, ticker: "MSCI", publico: true, publicadoEm: dia("2026-10-19"),
  },
  {
    // Vídeo alojado na Whop (Mux): falta passar para o YouTube como não listado.
    id: "whop_lesn_hLq0FSE1H8OgX", serie: "a-minha-jornada", episodio: 2, tipo: "VIDEO",
    titulo: "Equipa de gestão",
    resumo: "Como olho para a equipa de gestão de uma empresa antes de investir.",
    duracaoSeg: 127, publicadoEm: ESCONDIDO,
  },
  // ── Lives (todas públicas no canal), por ordem de data ──
  {
    id: "yt_live_C1A4Kd89lzA", serie: "lives", episodio: 1, tipo: "VIDEO",
    titulo: "Livestream: mercados financeiros",
    resumo: "Gravação da live de 18 de setembro de 2026 no canal, sobre os mercados financeiros.",
    youtubeId: "C1A4Kd89lzA", duracaoSeg: 774, publico: true, publicadoEm: dia("2026-09-18"),
  },
  {
    id: "yt_live_7XBlhPTyDRU", serie: "lives", episodio: 2, tipo: "VIDEO",
    titulo: "Live de 19 de setembro",
    resumo: "Gravação da live de 19 de setembro de 2026 no canal.",
    youtubeId: "7XBlhPTyDRU", duracaoSeg: 5143, publico: true, publicadoEm: dia("2026-09-19"),
  },
  {
    id: "whop_lesn_fpzw3P7w7Kqr6", serie: "lives", episodio: 3, tipo: "VIDEO",
    titulo: "Guerra entre a China e os EUA? Vendi a minha posição na TSMC",
    resumo: "Live sobre um possível conflito entre os EUA e a China e sobre a forma como a TSMC e Taiwan estão a lidar com a situação.",
    youtubeId: "b5v82ELxl9I", duracaoSeg: 5215, publico: true, publicadoEm: dia("2026-09-20"),
  },
  {
    id: "yt_live_vj3EydDMZtc", serie: "lives", episodio: 4, tipo: "VIDEO",
    titulo: "Live sobre a MSCI e a S&P Global",
    resumo: "Gravação da live de 1 de outubro de 2026 sobre a MSCI e a S&P Global.",
    youtubeId: "vj3EydDMZtc", duracaoSeg: 7233, ticker: "MSCI", publico: true, publicadoEm: dia("2026-10-01"),
  },
  {
    id: "yt_live_fM7D1nHeUXM", serie: "lives", episodio: 5, tipo: "VIDEO",
    titulo: "Decisão da Fed e resultados da Microsoft e da Google (com Gabriel Korz)",
    resumo: "Live de 29 de outubro de 2026 com o Gabriel Korz: a decisão do FOMC e os resultados da Microsoft, da Google e de outras.",
    youtubeId: "fM7D1nHeUXM", duracaoSeg: 8687, publico: true, publicadoEm: dia("2026-10-29"),
  },
  {
    id: "yt_live_XJQRLpwNWig", serie: "lives", episodio: 6, tipo: "VIDEO",
    titulo: "Resultados da Uber e mais (com Gabriel Korz e Gonçalo Trigo)",
    resumo: "Live de 5 de novembro de 2026 com o Gabriel Korz e o Gonçalo Trigo sobre os resultados da Uber e outros temas.",
    youtubeId: "XJQRLpwNWig", duracaoSeg: 5934, ticker: "UBER", publico: true, publicadoEm: dia("2026-11-05"),
  },
  // ── Vídeos públicos do canal (sem série; aparecem em "Grátis no canal") ──
  {
    id: "yt_VpP57PigDY8", tipo: "VIDEO", titulo: "A minha aposta no mercado para 2026",
    resumo: "A Uber caiu cerca de 28 % no último ano e o mercado acha que os robotaxis vão acabar com ela. Porque acho que o mercado está errado.",
    youtubeId: "VpP57PigDY8", duracaoSeg: 370, ticker: "UBER", publico: true, publicadoEm: dia("2026-10-03"),
  },
  {
    id: "yt_IS6R9INFuQw", tipo: "VIDEO", titulo: "Porque é que Portugal é pobre?",
    resumo: "Portugal já foi mais rico do que a França e muito mais rico do que a Espanha. Depois, em poucas décadas, perdeu tudo.",
    youtubeId: "IS6R9INFuQw", duracaoSeg: 572, publico: true, publicadoEm: dia("2026-10-16"),
  },
  {
    id: "yt_OhA61uzMfZw", tipo: "VIDEO", titulo: "A Europa caiu: o Prémio Nobel já avisou",
    resumo: "A França paga hoje mais juros do que a Itália, não tem um orçamento equilibrado há 52 anos e vai pedir emprestados 340 mil milhões de euros em 2027.",
    youtubeId: "OhA61uzMfZw", duracaoSeg: 772, publico: true, publicadoEm: dia("2026-10-25"),
  },
  {
    id: "yt_tKcIifurDSo", tipo: "VIDEO", titulo: "A economia do Brasil nos próximos anos",
    resumo: "O Ibovespa teve a maior queda num só dia desde março de 2020 depois da vitória de Lula da Silva. O que esperar da economia brasileira.",
    youtubeId: "tKcIifurDSo", duracaoSeg: 812, publico: true, publicadoEm: dia("2026-11-02"),
  },
  {
    id: "yt_5Gzp2V9Epkw", tipo: "VIDEO", titulo: "O 25 de Novembro salvou Portugal?",
    resumo: "Em março de 1975, quase toda a banca e todos os seguros passaram para o Estado. Oito meses depois, o 25 de Novembro mudou o rumo do país.",
    youtubeId: "5Gzp2V9Epkw", duracaoSeg: 1080, publico: true, publicadoEm: dia("2026-11-26"),
  },
  {
    // PDF na app Files da Whop: falta carregar em /admin/membros.
    id: "whop_dossie_dassault", tipo: "DOSSIE",
    titulo: "Dossiê Dassault Systèmes",
    resumo: "O dossiê de negócio da Dassault Systèmes: o que faz, como ganha dinheiro, riscos e tese.",
    ticker: "DSY", publicadoEm: ESCONDIDO,
  },
  {
    // PDF na app Files da Whop: falta carregar em /admin/membros.
    id: "whop_dossie_uber", tipo: "DOSSIE",
    titulo: "Dossiê Uber",
    resumo: "O dossiê de negócio da Uber: o que faz, como ganha dinheiro, riscos e tese.",
    ticker: "UBER", publicadoEm: ESCONDIDO,
  },
]

async function main() {
  const ids: Record<string, string> = {}
  for (const s of SERIES) {
    const r = await prisma.membroSerie.upsert({
      where: { slug: s.slug },
      update: { titulo: s.titulo, descricao: s.descricao, ordem: s.ordem },
      create: s,
      select: { id: true },
    })
    ids[s.slug] = r.id
  }

  // Tickers que não existam na base ficam a null (a relação é só por texto, mas o link /stock/X partia).
  const existentes = new Set(
    (await prisma.company.findMany({ where: { ticker: { in: ITENS.flatMap((i) => (i.ticker ? [i.ticker] : [])) } }, select: { ticker: true } })).map((c) => c.ticker),
  )

  for (const { serie, ticker, ...i } of ITENS) {
    const dados = {
      ...i,
      ticker: ticker && existentes.has(ticker) ? ticker : null,
      serieId: serie ? ids[serie] : null,
    }
    // Não estraga o que o Tiago já completou à mão (link, PDF, data) se correr outra vez.
    const atual = await prisma.membroConteudo.findUnique({ where: { id: i.id }, select: { youtubeId: true, ficheiroUrl: true, publicadoEm: true } })
    if (atual) {
      await prisma.membroConteudo.update({
        where: { id: i.id },
        data: {
          titulo: dados.titulo,
          resumo: dados.resumo,
          serieId: dados.serieId,
          episodio: dados.episodio,
          duracaoSeg: dados.duracaoSeg,
          ticker: dados.ticker,
          publico: dados.publico ?? false,
          // Só preenche o vídeo (e a data) se ainda não tiver — nunca troca um link posto à mão.
          ...(!atual.youtubeId && dados.youtubeId ? { youtubeId: dados.youtubeId, publicadoEm: dados.publicadoEm } : {}),
        },
      })
    } else {
      await prisma.membroConteudo.create({ data: dados })
    }
  }

  const ids_ = ITENS.map((i) => i.id)
  const n = await prisma.membroConteudo.count({ where: { id: { in: ids_ } } })
  const escondidos = await prisma.membroConteudo.count({ where: { id: { in: ids_ }, publicadoEm: { gt: new Date() } } })
  const publicos = await prisma.membroConteudo.count({ where: { id: { in: ids_ }, publico: true } })
  console.log(`Séries: ${SERIES.length} · conteúdos: ${n} (${publicos} públicos, ${escondidos} à espera de link/PDF)`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
