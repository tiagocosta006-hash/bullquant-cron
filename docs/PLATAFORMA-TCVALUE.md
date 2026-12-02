# Plataforma TCValue (`feat/carteira-tiago`)

Nota técnica para o Alex e o Nando sobre a integração da plataforma **TCValue Group** dentro da BullValue.

---

## 1. O que é

A **Plataforma TCValue** é a área de membros do grupo do Tiago dentro da própria aplicação BullValue:
- **Mesmo login e mesma base de dados** da BullValue (Supabase Auth + Prisma).
- **Layout próprio sempre escuro** (`app/[locale]/(tcvalue)/layout.tsx` e `app/[locale]/(tcvalue)/tcvalue.css`), com classes `.dark.tcvalue`, fundo `#0a0b0e` e cor primária `#e5483b`, sem o `TopNav`, dock ou fundo cartográfico da BullValue.
- **Cabeçalho dedicado** (`components/tcvalue/TCValueHeader.tsx`) com navegação interna e ligações de saída para a BullValue (`/dashboard`) e para o site do Tiago (`https://tiagocostavalue.com`).
- **Páginas principais**:
  - `/membros` — início em estilo streaming (destaque, novidades, filas por série/coleção, análises, vídeos e atalho para a carteira).
  - `/membros/videos` — listagem de vídeos não listados do YouTube.
  - `/membros/analises` — listagem de análises de empresas.
  - `/membros/[id]` — detalhe do vídeo (`youtube-nocookie.com`) ou análise (Markdown + ficheiro opcional).
  - `/membros/carteira` — a carteira do Tiago, movida para dentro da plataforma TCValue.
- **Administração**: `/admin/membros` para publicar, editar, agendar e apagar conteúdos (com aviso opcional no Discord).

---

## 2. Quem tem acesso

`lib/membros/acesso.ts` reutiliza **exatamente** a regra de `lib/carteira/acesso.ts` (`acessoCarteira`):

```ts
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
```

Em resumo:
- **Admins** (`isPulseAdmin(user.email)`, via `ANALYTICS_ADMIN_EMAILS`): acesso total.
- **Contas `PRO` do grupo**: têm acesso se `whopProductId !== PLANOS.pro.whopProduto` (inclui contas `PRO` atribuídas manualmente sem produto Whop).
- **Anónimos, contas gratuitas e contas apenas "BullValue PRO"** (`soPro: true` em `acessoMembros`): veem a página em modo tapado (título, resumo, data, tipo e ticker) com o bloco `MembrosFechado` a apontar para `/pricing` (ou `/login`).

---

## 3. Ficheiros novos e alterados

### Novos
- `app/[locale]/(tcvalue)/layout.tsx` — Layout escuro da plataforma TCValue com cabeçalho próprio e rodapé.
- `app/[locale]/(tcvalue)/tcvalue.css` — Variáveis CSS do tema escuro TCValue (`#0a0b0e` / `#e5483b`).
- `app/[locale]/(tcvalue)/membros/page.tsx` — Página inicial `/membros` estilo streaming.
- `app/[locale]/(tcvalue)/membros/videos/page.tsx` — Catálogo completo de vídeos (`/membros/videos`).
- `app/[locale]/(tcvalue)/membros/analises/page.tsx` — Catálogo completo de análises (`/membros/analises`).
- `app/[locale]/(tcvalue)/membros/[id]/page.tsx` — Página de detalhe de vídeo/análise (`/membros/[id]`, `noindex`).
- `app/[locale]/(tcvalue)/membros/carteira/page.tsx` — Página da carteira do Tiago movida para `/membros/carteira`.
- `app/[locale]/(app)/admin/membros/page.tsx` — Painel de administração `/admin/membros`.
- `app/[locale]/(app)/admin/membros/actions.ts` — Server Actions `guardarConteudo` e `apagarConteudo`.
- `components/tcvalue/TCValueHeader.tsx` — Cabeçalho da plataforma TCValue (desktop e mobile).
- `components/membros/AvisoAnaliseEmpresa.tsx` — Banner em `/stock/[ticker]` quando existem conteúdos de membros para o ticker.
- `components/membros/BotaoApagar.tsx` — Botão com confirmação para apagar conteúdos no admin.
- `components/membros/ConteudoCard.tsx` — Cartão de conteúdo (miniatura YouTube só para membros; cadeado quando tapado).
- `components/membros/ConteudoForm.tsx` — Formulário de criação/edição de conteúdos no admin.
- `components/membros/Destaque.tsx` — Cartão de destaque principal no topo de `/membros`.
- `components/membros/Fila.tsx` — Fila horizontal com scroll para agrupar conteúdos.
- `components/membros/ListaConteudos.tsx` — Grelha reutilizada em `/membros/videos` e `/membros/analises`.
- `components/membros/MembrosFechado.tsx` — Bloco de bloqueio/conversão para não-membros.
- `components/membros/TextoAnalise.tsx` — Renderizador de Markdown simples para análises.
- `lib/membros/acesso.ts` — `acessoMembros`, que delega em `acessoCarteira` e calcula `soPro`.
- `lib/membros/dados.ts` — Queries Prisma (`lerConteudos`, `lerConteudo`) com separação `TAPADO`/`COMPLETO`, parsing de `youtubeId` e helpers.
- `lib/membros/discord.ts` — Seleção de webhook (`DISCORD_MEMBROS_WEBHOOK` + fallback) e payload do embed Discord.
- `prisma/sql/2026-12-02_membro_conteudos.sql` — SQL manual para criar o enum `membro_conteudo_tipo`, a tabela `membro_conteudos` e os respetivos índices.

### Alterados
- `app/[locale]/(app)/carteira/page.tsx` — Redireciona `/carteira` (preservando `?ver=`) para `/membros/carteira`.
- `app/[locale]/(app)/admin/carteira/actions.ts` — Atualiza `revalidatePath` para `/[locale]/membros/carteira`.
- `app/[locale]/(app)/admin/carteira/page.tsx` — Atualiza o link de retorno para `/membros/carteira`.
- `app/[locale]/(app)/stock/[ticker]/page.tsx` — Adiciona `<AvisoAnaliseEmpresa ticker={company.ticker} />`.
- `components/carteira/CarteiraFechada.tsx` — Atualiza o `redirect` do login para `/membros/carteira`.
- `components/layout/TopNav.tsx` — Substitui a entrada `Carteira` (`/carteira`) por `TCValue Group` (`/membros`).
- `components/layout/CommandMenu.tsx` — Adiciona `/membros` e atualiza o atalho da carteira para `/membros/carteira`.
- `lib/carteira/discord.ts` — Atualiza `urlCarteira` para apontar para `/membros/carteira`.
- `messages/pt.json` e `messages/en.json` — Adiciona traduções para `nav.membros`, `tcvalue`, `membros` e `membrosAdmin`.
- `next.config.ts` — Atualiza o CSP (`img-src` com `https://i.ytimg.com`; `frame-src` com `https://www.youtube-nocookie.com`).
- `prisma/schema.prisma` — Adiciona o modelo `MembroConteudo` (`membro_conteudos`) e o enum `MembroConteudoTipo` (`membro_conteudo_tipo`).

---

## 4. Base de dados

Aplicar o ficheiro [`prisma/sql/2026-12-02_membro_conteudos.sql`](../prisma/sql/2026-12-02_membro_conteudos.sql) diretamente em produção através do **SQL Editor do Supabase**.

**Porquê NÃO usar `prisma db push` nem `prisma migrate`:**
- Existe *drift* entre o `prisma/schema.prisma` e o estado real da base de dados.
- Em testes locais, o `prisma db push` tentou apagar a tabela `fundamental_notes`.
- O SQL explícito cria apenas o enum `membro_conteudo_tipo`, a tabela `membro_conteudos` (incluindo a coluna `colecao`) e os respetivos índices, sem tocar em tabelas existentes.

---

## 5. Variáveis de ambiente

- `DISCORD_MEMBROS_WEBHOOK` *(opcional)*: URL do webhook privado do Discord para avisar novos vídeos e análises. Se não estiver definida, faz fallback automático para `DISCORD_CARTEIRA_PRIVADO_WEBHOOK` (`lib/membros/discord.ts`).
- Variáveis já existentes utilizadas pela funcionalidade:
  - `ANALYTICS_ADMIN_EMAILS` (define quem é admin em `isPulseAdmin`).
  - `DISCORD_CARTEIRA_PRIVADO_ROLE_ID` (menção de role no Discord, opcional).
  - `NEXT_PUBLIC_SITE_URL` (base para os links nas notificações; fallback `https://thebullvalue.com`).

---

## 6. Segurança

- **Isolamento no servidor**: em `lib/membros/dados.ts`, `lerConteudos` e `lerConteudo` usam `select: acesso.membro ? COMPLETO : TAPADO`. Os campos sensíveis (`youtubeId`, `corpo` e `ficheiroUrl`) **nunca** são selecionados nem enviados ao cliente para quem não é membro.
- **Miniaturas e player**: `ConteudoCard.tsx` só renderiza a imagem de `i.ytimg.com` quando `youtubeId` está presente; na vista tapada mostra apenas um cadeado. O leitor usa `https://www.youtube-nocookie.com/embed/...`.
- **Links externos e indexação**: `ficheiroValido` só aceita URLs `https:`; `/membros/[id]` exporta `dynamic = "force-dynamic"` e `robots: { index: false, follow: false }`.
- **Admin**: `admin/membros/actions.ts` verifica `eAdmin()` em cada Server Action.
- **CSP (`next.config.ts`)**: `img-src` permite `https://i.ytimg.com` e `frame-src` permite `https://www.youtube-nocookie.com`.
- **Teste de verificação (feito a 2/12/2026, local):** servidor com `DEV_UNLOCK_PRO=false` e `curl` sem sessão a `/membros`, `/membros/<id>` (vídeo e análise), `/membros/videos` e `/membros/analises`: **0 ocorrências** dos IDs dos vídeos, de `i.ytimg.com`, de `youtube-nocookie.com/embed`, do texto da análise e do link do PDF. Com o login de desenvolvimento ligado (admin), tudo aparece, como devia. Repetir depois do deploy (passo 5).

---

## 7. Mudanças visíveis para quem já usa

- No menu principal da BullValue (`TopNav` e `messages/pt.json`), o item **Carteira** (`/carteira`) passa a ser **TCValue Group** (`/membros`).
- No `CommandMenu`, passam a existir as entradas `/membros` e `/membros/carteira`.
- O endereço antigo `/carteira` (incluindo `?ver=...`) **redireciona** automaticamente para `/membros/carteira`, mantendo links antigos (Discord, favoritos, partilhas) funcionais.
- Nas páginas de ações (`/stock/[ticker]`), aparece um banner discreto a indicar quando existem análises/vídeos de membros para essa empresa.

---

## 8. Checklist de deploy

1. Abrir o **SQL Editor do Supabase** (produção) e executar o conteúdo de `prisma/sql/2026-12-02_membro_conteudos.sql` (**não** correr `prisma db push` nem `prisma migrate`).
   - ⚠️ A **carteira** (`carteira_posicoes`, `carteira_movimentos` e os enums, commits 82ce7a2…b02526f deste ramo) também ainda não está em produção e **não tem SQL guardado**: gerar o SQL só dessas tabelas com `prisma migrate diff --from-url <produção> --to-schema-datamodel prisma/schema.prisma --script`, **rever à mão e tirar qualquer `DROP`**, e aplicar no mesmo passo.
2. Confirmar as variáveis de ambiente em produção: definir `DISCORD_MEMBROS_WEBHOOK` (opcional; sem ela usa `DISCORD_CARTEIRA_PRIVADO_WEBHOOK`) e garantir que `DEV_UNLOCK_PRO` não está ativo.
3. Fazer build/deploy do ramo `feat/carteira-tiago` (o `prisma generate` deve refletir `MembroConteudo` e o `next.config.ts` atualiza o CSP).
4. Validar no browser: `/membros` abre com o layout escuro TCValue, o menu da BullValue mostra **TCValue Group**, e `/carteira` redireciona para `/membros/carteira`.
5. Validar segurança sem sessão (janela anónima ou `curl` a `/membros` e `/membros/<id>`): confirmar que não existem `youtubeId`, `corpo` nem `ficheiroUrl` no HTML.

---

## 9. Entrada direta pela landing do Tiago (`destino=membros`)

Quem subscreve a partir de `tiagocostavalue.com` não passa pelo dashboard da BullValue:

1. Botão do site → `/register?plano=comunidade&destino=membros` (faixa TCValue; só aparecem os planos do grupo, o "BullValue PRO" sozinho não).
2. `signup` (`app/[locale]/(auth)/actions.ts`) guarda o destino → checkout da Whop com o vermelho TCValue (`lib/whop.ts`) → regresso a `/bem-vindo?…&destino=membros`.
3. `/bem-vindo`: com o PRO já ativo, redireciona para `/membros?bemvindo=1` (faixa de boas-vindas + Discord). Sem sessão (email por confirmar), o link do email leva `next=/membros`.
4. Login: `redirect` aceita `/mic` e páginas `/membros…` (lista fechada em `lib/membros/destino.ts`, sem URLs externos — testado com `https://mau.example`).
5. Dentro da plataforma, a caixa "Entrar no grupo" nunca manda para `/pricing`: sem conta vai para o registo com destino; com conta faz `POST /api/checkout` (plano comunidade, `destino=membros`, mesmo consentimento de início imediato dos preços).

Sem `destino`, o fluxo da BullValue fica exatamente como estava.

---

## 10. Séries, podcasts e dossiês (migração da Whop)

- **Tipos:** `VIDEO`, `PODCAST` (YouTube ou link de áudio), `ANALISE` (texto + PDF opcional), `DOSSIE` (PDF de uma empresa, com ticker).
- **Séries:** modelo `MembroSerie` (slug, título, descrição, capa, ordem). Cada série é uma fila no início e tem página `/membros/series/<slug>` com os episódios por ordem; cada episódio mostra o "Próximo episódio".
- **SQL para produção:** `prisma/sql/2026-12-02b_membro_series.sql` (depois do `2026-12-02_membro_conteudos.sql`; o segundo já não cria a coluna `colecao`, e o primeiro cria-a — aplicar os dois por ordem).
- **Importação da Whop:** `npx tsx scripts/importar_whop_membros.ts` (idempotente). Cria 4 séries e 10 conteúdos; 4 ficam agendados para 2099 (escondidos) até haver ficheiro: os vídeos "Porque investi na MSCI?" e "Equipa de gestão" (alojados na Whop/Mux, a passar para o YouTube como não listados) e os dossiês Dassault e Uber (PDF).
- **PDFs:** bucket **privado** `membros` no Supabase Storage (criar em produção). O upload é feito em `/admin/membros` (Server Action, limite `serverActions.bodySizeLimit = 26mb` no `next.config.ts`); o HTML nunca tem o endereço — a página liga a `/api/membros/ficheiro/<id>`, que confirma o acesso e redireciona para um link assinado de 60 s. Sem `SUPABASE_SERVICE_ROLE_KEY`, o upload devolve "armazenamento não configurado" e pode usar-se um link https.
- **Agendados:** conteúdo com data futura não aparece nas listas nem abre pelo link direto, exceto para admins.

## 11. Vídeos públicos do canal

- Campo `publico` (`prisma/sql/2026-12-02c_membro_publico.sql`): conteúdo público chega completo a toda a gente (o PDF continua só para membros). Na página inicial aparece a fila "Grátis no canal do YouTube".
- O script de importação junta os 6 vídeos públicos e as 6 lives gravadas do canal; o vídeo da MSCI que estava alojado na Whop é o mesmo que está público no canal, por isso usa o link público.
- `/admin/membros` → "Trazer vídeos novos do canal": lê o feed público do canal (`youtube.com/feeds/videos.xml`), ignora os Shorts (`/shorts/` no link) e cria os vídeos longos que faltam, como públicos e sem série.
- Testado sem sessão: 0 ocorrências dos 5 vídeos não listados em todas as páginas; os públicos aparecem com leitor; os agendados dão 404.
