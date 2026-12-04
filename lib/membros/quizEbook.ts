/**
 * Quiz do ebook "As minhas regras para escolher empresas" (v4, novembro 2026),
 * um módulo por capítulo. Tudo o que está aqui sai do texto do ebook; quando
 * o ebook mudar, rever as perguntas do capítulo que mudou.
 *
 * É conteúdo do Tiago (em português, como o ebook), não texto de interface:
 * por isso vive aqui e não em messages/*.json.
 */

export type Pergunta = {
  pergunta: string
  opcoes: string[]
  /** Índice da opção certa em `opcoes`. */
  certa: number
  /** Porque é esta a resposta, nas palavras do ebook. */
  explicacao: string
}

export type ModuloQuiz = {
  /** Usado no URL: /membros/quiz/<slug>. */
  slug: string
  capitulo: number
  titulo: string
  perguntas: Pergunta[]
}

/** Conteúdo da plataforma a que o quiz pertence (o ebook em PDF). */
export const QUIZ_CONTEUDO_ID = "ebook-regras"

export const MODULOS_QUIZ: ModuloQuiz[] = [
  {
    slug: "longo-prazo",
    capitulo: 1,
    titulo: "Porque invisto a longo prazo",
    perguntas: [
      {
        pergunta: "Qual é o horizonte com que o Tiago investe numa empresa?",
        opcoes: ["Alguns meses", "Um a dois anos", "Cinco a dez anos", "Só até o preço subir 20%"],
        certa: 2,
        explicacao: "O horizonte é de cinco a dez anos: a esse prazo, o que decide o resultado é o negócio e o tempo.",
      },
      {
        pergunta: "Com 100 € por mês durante 40 anos, o que acontece se o rendimento passar de 7% para 9% ao ano?",
        opcoes: ["Quase nada muda", "O resultado quase duplica (262 mil € → 468 mil €)", "Ganhas mais 2% no total", "Perdes dinheiro com o risco extra"],
        certa: 1,
        explicacao: "Dois pontos de rendimento a mais por ano quase duplicam o resultado a 40 anos: 262 mil € a 7% contra 468 mil € a 9%.",
      },
      {
        pergunta: "No estudo de Barber e Odean (2000), quanto renderam os 20% de famílias que mais negociavam?",
        opcoes: ["17,9% ao ano, igual ao mercado", "11,4% ao ano, bem abaixo do mercado", "25% ao ano, acima do mercado", "Perderam todo o dinheiro"],
        certa: 1,
        explicacao: "Os que mais compravam e vendiam renderam 11,4% ao ano; o mercado rendeu cerca de 17,9%. Custos, impostos e decisões a quente comem o rendimento.",
      },
      {
        pergunta: "Investir a longo prazo quer dizer nunca vender?",
        opcoes: ["Sim, nunca se vende uma ação", "Não: vender tem de ter uma razão melhor do que o preço ter mexido", "Não: vende-se sempre que o preço sobe 10%", "Sim, só se vende na reforma"],
        certa: 1,
        explicacao: "Não quer dizer nunca vender. Quer dizer que vender tem de ter uma razão melhor do que o preço ter mexido esta semana (capítulo 9).",
      },
    ],
  },
  {
    slug: "por-onde-comecei",
    capitulo: 2,
    titulo: "Por onde comecei",
    perguntas: [
      {
        pergunta: "Por onde começou o Tiago, antes de escolher empresas?",
        opcoes: ["Criptomoedas", "Um ETF do S&P 500", "Day trading", "Ações de bancos portugueses"],
        certa: 1,
        explicacao: "Começou por um ETF do S&P 500, que continua a ser uma parte grande da carteira.",
      },
      {
        pergunta: "Que parte da carteira sugere pôr num ETF do S&P 500 a quem está a começar?",
        opcoes: ["5 a 10%", "Entre 50 e 75%", "100%, sempre", "Nada: o melhor é escolher empresas"],
        certa: 1,
        explicacao: "A melhor forma de começar é pôr entre 50 e 75% da carteira num ETF do S&P 500. As ações individuais são onde se aprende.",
      },
      {
        pergunta: "Tens um ETF do S&P 500 e compras um ETF de tecnologia. Qual é o cuidado?",
        opcoes: ["Nenhum, estás mais diversificado", "Duplicação: muitas dessas empresas já estão no S&P 500", "Os ETF de tecnologia não pagam dividendos", "Tens de vender o S&P 500 primeiro"],
        certa: 1,
        explicacao: "Um ETF de tecnologia ou de semicondutores tem muitas das empresas que já estão no S&P 500. Achas que estás a diversificar e estás a concentrar.",
      },
      {
        pergunta: "Uma empresa em que confias caiu muito. O que diz o ebook sobre isso?",
        opcoes: ["Vende já para não perder mais", "Pode ser uma excelente oportunidade para reforçar", "Espera que volte ao preço de compra e vende", "Muda para day trading"],
        certa: 1,
        explicacao: "O facto de ter caído é, aliás, uma excelente oportunidade para reforçar a posição numa empresa em que confio.",
      },
    ],
  },
  {
    slug: "as-minhas-regras",
    capitulo: 3,
    titulo: "As minhas regras",
    perguntas: [
      {
        pergunta: "Qual é o número máximo de posições que o Tiago quer ter?",
        opcoes: ["Três", "Oito", "Vinte", "Não há limite"],
        certa: 1,
        explicacao: "Não quer ter mais do que oito posições, para estar absolutamente informado sobre cada empresa.",
      },
      {
        pergunta: "Como se prova que uma empresa tem vantagem competitiva?",
        opcoes: ["Pelo que a gestão diz na apresentação", "Pelos números: retenção alta, margens a subir e retorno sobre o capital acima da concorrência", "Pela subida da ação no último mês", "Pelo número de seguidores nas redes sociais"],
        certa: 1,
        explicacao: "Qualquer empresa diz que tem vantagem. A regra 2 é vê-la nos números: clientes que ficam, margens que sobem e retorno acima da concorrência.",
      },
      {
        pergunta: "Que tipo de receita dá mais confiança?",
        opcoes: ["Vendas que dependem de um bom ano", "Subscrições e contratos que se renovam todos os anos", "Receita de uma única grande encomenda", "Ganhos com a venda de ativos"],
        certa: 1,
        explicacao: "Regra 3: receita recorrente e previsível, como subscrições e contratos que se renovam.",
      },
      {
        pergunta: "Qual destes negócios o Tiago evita?",
        opcoes: ["Empresas dominantes com receita recorrente", "Fabricantes de automóveis, com investimento enorme e margens baixas", "Empresas que recompram ações", "Empresas com gestão que tem ações próprias"],
        certa: 1,
        explicacao: "Evita negócios com investimentos enormes e constantes e margens baixas (como fabricantes de automóveis), risco de crédito dos bancos, risco geopolítico e software simples que a IA substitui.",
      },
    ],
  },
  {
    slug: "como-estudo",
    capitulo: 4,
    titulo: "Como estudo uma empresa",
    perguntas: [
      {
        pergunta: "Em que momento do estudo olha o Tiago para o preço?",
        opcoes: ["Logo no início", "A meio, depois dos números", "Só no fim, depois do negócio, números, gestão e riscos", "Nunca olha para o preço"],
        certa: 2,
        explicacao: "A ordem importa: negócio, crescimento, vantagem, números, gestão, riscos e só no fim o preço. Se começas pelo preço, vais procurar argumentos para o que já queres comprar.",
      },
      {
        pergunta: "Qual é o teste para saber se percebeste o negócio?",
        opcoes: ["Saber o preço-alvo dos analistas", "Conseguir explicar como ganha dinheiro em duas frases", "Ter lido todos os relatórios dos últimos dez anos", "Conhecer o presidente executivo"],
        certa: 1,
        explicacao: "Como ganha dinheiro? Quem paga, porquê e com que frequência? Se não consegue explicar isto em duas frases, ainda não percebeu a empresa.",
      },
      {
        pergunta: "Os lucros sobem e o preço não sai do sítio. Que pergunta faz o Tiago?",
        opcoes: ["Quando é que o preço vai disparar?", "O que é que o mercado está a ver que eu não estou?", "Devo vender já?", "Qual é a linha de suporte no gráfico?"],
        certa: 1,
        explicacao: "Às vezes é um risco real, outras vezes é só uma narrativa. A resposta a esta pergunta é, muitas vezes, a análise inteira.",
      },
      {
        pergunta: "No passo dos riscos, qual é a pergunta central?",
        opcoes: ["O que teria de acontecer para a minha tese estar errada?", "Quanto vou ganhar no melhor cenário?", "Os analistas recomendam comprar?", "A ação subiu este ano?"],
        certa: 0,
        explicacao: "Passo 6, os riscos: o que teria de acontecer para a minha tese estar errada?",
      },
    ],
  },
  {
    slug: "gestao",
    capitulo: 5,
    titulo: "A equipa de gestão",
    perguntas: [
      {
        pergunta: "Qual é o sinal mais forte numa equipa de gestão?",
        opcoes: ["Um salário fixo muito alto", "Ter uma parte grande da sua riqueza em ações da empresa e comprá-las do próprio bolso", "Aparecer muitas vezes na televisão", "Mudar de estratégia todos os anos"],
        certa: 1,
        explicacao: "O sinal mais forte é o gestor ter dinheiro próprio na empresa e, melhor ainda, comprar ações com o seu próprio dinheiro.",
      },
      {
        pergunta: "Porque é que um gestor pago só por resultados de um ano pode ser um problema?",
        opcoes: ["Porque ganha pouco", "Porque tem incentivos para fazer o ano parecer bom, em vez de construir uma empresa melhor", "Porque não pode comprar ações", "Não é problema nenhum"],
        certa: 1,
        explicacao: "Um gestor pago com ações que só pode vender daqui a vários anos tem incentivos para construir uma empresa melhor.",
      },
      {
        pergunta: "Porque valoriza o Tiago empresas controladas por uma família ou pelo fundador?",
        opcoes: ["Porque pagam mais dividendos", "Porque quem quer deixar a empresa aos filhos pensa em décadas", "Porque nunca têm dívida", "Porque são sempre mais baratas"],
        certa: 1,
        explicacao: "Quem herdou uma empresa e a quer deixar aos filhos pensa em décadas. Com um gestor contratado, pergunta-se sempre quais são os incentivos dele.",
      },
      {
        pergunta: "Qual destas NÃO é uma das perguntas sobre o que a gestão faz com o dinheiro?",
        opcoes: ["As aquisições correram bem ou destruíram valor?", "Recompram ações quando estão baratas?", "A dívida serve para crescer ou para tapar buracos?", "Quantos seguidores tem o presidente executivo?"],
        certa: 3,
        explicacao: "As três perguntas são sobre aquisições, recompras e dívida.",
      },
    ],
  },
  {
    slug: "preco-nao-e-valor",
    capitulo: 6,
    titulo: "Preço não é valor",
    perguntas: [
      {
        pergunta: "Qual é a diferença entre preço e valor?",
        opcoes: ["São a mesma coisa", "Preço é o que pagas; valor é o que o negócio vale", "O valor é sempre mais alto do que o preço", "O preço é definido pela gestão"],
        certa: 1,
        explicacao: "A longo prazo aproximam-se, porque o preço acompanha os lucros. A curto prazo podem andar muito afastados: aí estão as oportunidades e os erros.",
      },
      {
        pergunta: "Com que compara o Tiago o P/E de uma empresa?",
        opcoes: ["Com 15, que é o valor justo para todas", "Com a história da própria empresa e depois com os concorrentes diretos", "Com a inflação do ano", "Não usa o P/E"],
        certa: 1,
        explicacao: "O P/E sozinho diz pouco. Compara com a média e a mediana da própria empresa e depois com os concorrentes. O caro é relativo: paga-se caro a qualidade.",
      },
      {
        pergunta: "Porque olha para o lucro POR AÇÃO e não para o lucro total?",
        opcoes: ["Porque é mais fácil de calcular", "Porque a empresa pode aumentar o lucro emitindo ações e tu ficas com uma fatia menor", "Porque o lucro total não é publicado", "Por causa dos impostos"],
        certa: 1,
        explicacao: "O que te interessa é quanto cabe a cada ação.",
      },
      {
        pergunta: "Que margem de segurança procura normalmente no DCF?",
        opcoes: ["Nenhuma: o DCF é exato", "Cerca de 20%", "Pelo menos 80%", "Só usa análise técnica"],
        certa: 1,
        explicacao: "Procura uma margem à volta dos 20% entre o valor estimado e o preço, sem tratar o DCF como verdade: pequenas mudanças nos pressupostos mudam muito o resultado.",
      },
    ],
  },
  {
    slug: "conviccao-especulacao",
    capitulo: 7,
    titulo: "Convicção ou especulação",
    perguntas: [
      {
        pergunta: "Segundo o ebook, especular é proibido?",
        opcoes: ["Sim, nunca se deve especular", "Não: o problema é não saber que se está a especular, e com quanto", "Sim, a não ser em criptomoedas", "Não, e deve ser a maior parte da carteira"],
        certa: 1,
        explicacao: "Especular não é proibido. O problema é não saber quando estás a especular, e com quanto.",
      },
      {
        pergunta: "Qual é o tamanho máximo de uma posição especulativa?",
        opcoes: ["3 a 4%, no máximo 5% da carteira", "25% da carteira", "50% se a história for boa", "Não há limite"],
        certa: 0,
        explicacao: "Fica pequena: 3 a 4% da carteira, no máximo 5%. Se correr mal, a carteira aguenta.",
      },
      {
        pergunta: "O que distingue uma posição de convicção?",
        opcoes: ["Alguém importante disse que ia disparar", "Uma empresa estudada, com historial, números que confirmam a tese e riscos conhecidos", "Uma tecnologia nova de que toda a gente fala", "Ter subido muito no último mês"],
        certa: 1,
        explicacao: "A especulação é uma aposta numa história; a convicção é uma empresa estudada, com números que confirmam a tese.",
      },
      {
        pergunta: "Porque é que a convicção é crucial quando uma posição cai 30%?",
        opcoes: ["Porque obriga a vender logo", "Porque sabes porque estás lá e consegues pensar com calma", "Porque garante que a ação volta a subir", "Não é importante"],
        certa: 1,
        explicacao: "Sem convicção, quando uma posição cai 30%, vendes logo. Com ela, consegues pensar com calma.",
      },
    ],
  },
  {
    slug: "quando-o-mercado-cai",
    capitulo: 8,
    titulo: "Quando o mercado cai",
    perguntas: [
      {
        pergunta: "Quedas de 20% a 40% são…",
        opcoes: ["Sinal de que tens de sair da bolsa", "Parte normal de investir em ações", "Impossíveis em boas empresas", "Sempre culpa da gestão"],
        certa: 1,
        explicacao: "As quedas vão acontecer. Quedas de 20% ou 40% fazem parte de investir em ações. O que conta é o que fazes quando chegam.",
      },
      {
        pergunta: "Qual é a primeira pergunta quando uma empresa da carteira cai?",
        opcoes: ["Quanto perdi?", "Mudou o negócio, ou só o humor do mercado?", "Qual é o próximo suporte técnico?", "O que dizem nas redes sociais?"],
        certa: 1,
        explicacao: "Se a tese continua de pé, a queda é um desconto. Se algo pôs a tese em causa, é hora de fechar a posição.",
      },
      {
        pergunta: "O que mostra o exemplo da Meta?",
        opcoes: ["Que a Meta é uma má empresa", "Que a euforia engana tanto como o pânico: a empresa mudou pouco, o preço mudou muito", "Que se deve seguir os anúncios", "Que nunca se deve comprar tecnologia"],
        certa: 1,
        explicacao: "Num mês o mercado tratava-a como a pior empresa do mundo e, três semanas depois, como a melhor. A empresa não mudou assim tanto; mudou o preço.",
      },
      {
        pergunta: "Porque mantém o Tiago alguma reserva de dinheiro?",
        opcoes: ["Para pagar comissões", "Para conseguir reforçar nas quedas: assim uma crise é uma oportunidade", "Porque não encontra empresas", "Para fazer day trading"],
        certa: 1,
        explicacao: "Uma crise com dinheiro disponível e empresas que conheces é uma oportunidade. Sem dinheiro e com empresas que não percebes, é só medo.",
      },
    ],
  },
  {
    slug: "quando-vendo",
    capitulo: 9,
    titulo: "Quando vendo e quando não vendo",
    perguntas: [
      {
        pergunta: "Porque saiu o Tiago da Google?",
        opcoes: ["Porque o preço caiu", "Porque a Meta já ocupava esse espaço na carteira", "Porque os lucros desceram", "Por causa de Taiwan"],
        certa: 1,
        explicacao: "Uma das razões para vender: duas empresas ocupam o mesmo lugar na carteira.",
      },
      {
        pergunta: "Qual destas NÃO é, sozinha, uma razão para vender?",
        opcoes: ["A empresa não cumpre as regras", "Apareceu um risco novo que muda a tese", "O preço subiu muito", "Duas posições ocupam o mesmo lugar"],
        certa: 2,
        explicacao: "Boas empresas continuam a crescer. Vender um vencedor só porque subiu é muitas vezes cortar o que está a funcionar.",
      },
      {
        pergunta: "O que quer dizer \"manter não é o mesmo que reforçar\"?",
        opcoes: ["Que se deve sempre comprar mais", "Que há empresas que se mantêm sem pôr mais dinheiro, porque o preço já reflete o que se espera", "Que manter é o mesmo que vender", "Que só se reforça em ETF"],
        certa: 1,
        explicacao: "Na AMD, por exemplo: é para manter, não é para aumentar nem para vender.",
      },
      {
        pergunta: "No BCP, o que fez o Tiago?",
        opcoes: ["Comprou mais na queda", "Realizou metade e, mais tarde, o resto, porque a aposta já tinha cumprido o que esperava", "Mantém-no como posição principal", "Trocou-o pela MSCI no mesmo dia"],
        certa: 1,
        explicacao: "Uma aposta pontual que já cumpriu o que esperava é uma razão para vender.",
      },
    ],
  },
  {
    slug: "os-meus-erros",
    capitulo: 10,
    titulo: "Os erros que cometi",
    perguntas: [
      {
        pergunta: "De que erro nasceu a regra das oito posições?",
        opcoes: ["Ter empresas a mais, que não conseguia acompanhar", "Ter só uma empresa", "Ter comprado só ETF", "Ter vendido a Ferrari"],
        certa: 0,
        explicacao: "No início comprou automóveis, Spotify, Novo Nordisk, Take-Two, um ETF do Nasdaq… Não conseguia acompanhar tudo e várias não cumpriam as regras.",
      },
      {
        pergunta: "Porque é que a Ferrari é uma exceção aos fabricantes de automóveis?",
        opcoes: ["Porque é barata", "Porque é luxo: encomendas esgotadas, marca que ninguém copia e margens que um fabricante normal não tem", "Porque faz carros elétricos", "Porque não tem concorrência nenhuma em nada"],
        certa: 1,
        explicacao: "Os fabricantes normais precisam de investimento enorme e têm margens baixas. A Ferrari é luxo, não automóvel.",
      },
      {
        pergunta: "Qual foi o erro com a Google?",
        opcoes: ["Comprou caro demais", "Deixou uma narrativa popular (a IA ia acabar com a Google) decidir por ele", "Comprou com dívida", "Vendeu por causa do preço"],
        certa: 1,
        explicacao: "Não dedicou tempo suficiente a estudá-la e arrepende-se de não ter construído posição.",
      },
      {
        pergunta: "De onde vieram, no fundo, os erros?",
        opcoes: ["De falta de informação", "De não cumprir as regras que já conhecia", "Do azar", "Das comissões da corretora"],
        certa: 1,
        explicacao: "Os erros vieram de não cumprir as regras que já conhecia, não de falta de informação.",
      },
    ],
  },
  {
    slug: "tres-casos",
    capitulo: 11,
    titulo: "Três casos, do princípio ao fim",
    perguntas: [
      {
        pergunta: "Como ganha dinheiro a MSCI com os ETF?",
        opcoes: ["Gere o dinheiro dos fundos", "Cobra uma licença pelos índices que os ETF copiam, em média cerca de 0,0228% do valor do fundo por ano", "Empresta dinheiro aos investidores", "Vende ações próprias todos os anos"],
        certa: 1,
        explicacao: "A MSCI não gere dinheiro: cria os índices. Num ETF de 100 mil milhões de dólares, a licença dá cerca de 23 milhões por ano.",
      },
      {
        pergunta: "Em 2022 a bolsa caiu e o dinheiro nos ETF caiu quase 16%. O que aconteceu à receita da MSCI?",
        opcoes: ["Caiu 16%", "Cresceu 10%", "Ficou igual", "A empresa teve prejuízo"],
        certa: 1,
        explicacao: "Cerca de 73% da receita são subscrições pagas adiantadas, e a taxa é cobrada sobre o valor médio do ano.",
      },
      {
        pergunta: "Porque é que a Dassault é diferente do software que a IA pode substituir?",
        opcoes: ["Porque é mais barata", "Porque faz software ultracomplexo à volta do qual os clientes estão estruturados; trocar é caro e arriscado", "Porque não usa computadores", "Porque cresce mais depressa do que a Adobe"],
        certa: 1,
        explicacao: "Para clientes como a Boeing, a IA tende a ser acrescentada ao ecossistema que já usam, não a substituí-lo.",
      },
      {
        pergunta: "Porque trocou o Tiago a TSMC pela ASML?",
        opcoes: ["Porque a TSMC é uma má empresa", "Para trocar um risco geopolítico que não controla (Taiwan) por uma posição melhor no mesmo setor", "Porque a ASML não tem nenhum risco", "Porque a ASML era mais barata"],
        certa: 1,
        explicacao: "A TSMC é genial, mas depende de Taiwan. A ASML também tem riscos (China), mas a tese de longo prazo não depende de um único sítio no mapa.",
      },
    ],
  },
]

export function moduloQuiz(slug: string): ModuloQuiz | undefined {
  return MODULOS_QUIZ.find((m) => m.slug === slug)
}
