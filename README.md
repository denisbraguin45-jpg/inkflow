# INKFLOW — MVP beta

Simulador 3D de tatuagem + orçamento para tatuadores autônomos e estúdios pequenos.

> O INKFLOW mostra a tatuagem no corpo antes da agulha encostar a pele — e transforma essa
> simulação em um orçamento profissional em minutos.

## Rodar localmente

Pré-requisitos: Node.js 20+, Bun (ou npm) e um banco Postgres (Neon, Supabase ou local).

```bash
cd inkflow
bun install                 # instala as dependências deste app
cp .env.example .env        # preencha DATABASE_URL com a URL do Postgres
bun run setup               # prisma generate + db push + seed de demonstração
bun run dev                 # http://127.0.0.1:3001
```

**Acesso demo:** na tela de login, clique em *Entrar no estúdio de demonstração* (ou use
`demo@inkflow.app`). No beta local o código de 6 dígitos aparece na tela porque
`INKFLOW_SHOW_DEV_CODE=1`; sem provedor de e-mail ele também vai para o log do servidor.

**Link público demo:** `http://127.0.0.1:3001/q/demo` (abre sem login).

Scripts: `dev`, `build`, `start`, `typecheck`, `test`, `db:push`, `db:seed`, `setup`.

## O que está implementado (seção 2 do plano)

| Área | Entrega |
| --- | --- |
| Editor 3D | Escultura realista masculina e feminina (malha MakeHuman/MPFB2 CC0, 13.380 vértices), morph targets reais de gênero, massa e musculatura + altura em escala real, presets Magro/Atlético/Plus e sliders contínuos, 5 tons de pele (porcelana a retinta), rotação 360°, zoom, pan, reset, 12 regiões de câmera, aplicação por clique com raycast, decalque projetado na malha (`DecalGeometry`) preso ao triângulo da malha, controles de largura/altura em cm, rotação, inclinação, opacidade, duplicar, ocultar, excluir, camadas (até 10), salvar/reabrir, exportar PNG |
| Biblioteca | Upload PNG/JPG até 10 MB, redimensionamento para até 2.048 px, remoção de fundo branco de JPG por limiar, categorias, favoritos, busca, exclusão (bloqueada se o desenho estiver aplicado), biblioteca isolada por estúdio |
| Orçamento | Cliente, região, dimensões, estilo, complexidade, horas, sessões, observações, validade; cálculo `horas × valor/hora × complexidade × estilo × região` com piso no valor mínimo; valor final editável; link público com token e botão WhatsApp |
| Página do cliente | `/q/[token]` sem login e sem conta; corpo 3D interativo com as tatuagens; resumo da proposta; Aprovar, Solicitar alteração (texto) e Falar no WhatsApp; status refletido no painel |
| Painel | Cards de projetos ativos, enviados, aprovados, alterações solicitadas e faturamento estimado do mês; listas de projetos, clientes, orçamentos e biblioteca; configurações do estúdio e dos multiplicadores |
| Conta e multiempresa | Login sem senha por e-mail + código OTP (6 dígitos, 10 min), sessão JWT httpOnly de 7 dias, estúdio criado no primeiro acesso, `studio_id` em todas as tabelas de domínio, checagem de estúdio em toda consulta/mutação, papéis `owner`/`member`, limites de plano aplicados no servidor |

Snapshot imutável: ao gerar o link, o orçamento salva corpo, âncoras, imagens (data URL), preços
e textos em `quotes.snapshot_json`. Salvar o projeto depois não muda o link. Em *Orçamentos →
orçamento → Regenerar/Revogar link* o tatuador cria uma nova versão ou invalida o link.

## Stack e decisões

- **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind v4**, com design próprio escuro
  (carvão, creme e cobre).
- **Three.js puro + Zustand** no editor (em vez de React Three Fiber): a cena é imperativa
  (raycast, `DecalGeometry`, regeneração de decalques e exportação PNG), então o controle direto
  reduziu dependências e pontos de falha.
- **Corpo 3D realista (CC0):** malha base aberta do MakeHuman/MPFB2 (hm08, 13.380 vértices e
  26.756 triângulos) com morph targets de gênero (`caucasian-female-young` /
  `caucasian-male-young`) e grade 3×3 de peso × musculatura (`universal-*-young-*`). Um script
  (`scripts/build-body-asset.mjs`) converte os arquivos originais em `public/models/body.bin`
  (1,9 MB, deltas quantizados em Int16); origem e licença estão em `public/models/LICENSE.md`.
  Em runtime (`src/lib/bodyMorph.ts`) os pesos são interpolados de forma bilinear, os vértices
  recebem os deltas e a malha é normalizada para a altura escolhida (pés em y = 0). A cena usa
  material fosco de gesso/porcelana, luz de estúdio clara e sombra de contato.
  Cada tatuagem guarda **triângulo + coordenadas baricêntricas** (`faceIndex`, `baryU/V/W`),
  largura/altura em cm, rotação, inclinação e opacidade. O ponto e a normal são recalculados na
  geometria já com morphs, então o decalque acompanha mudanças de corpo, gênero e altura e mantém
  o tamanho em cm. Duplicar desloca a âncora no plano do triângulo. Articulações extremas ainda
  pedem ajuste manual de inclinação.
- **Backend:** Prisma + Postgres (Neon na Vercel). Toda tabela de domínio tem `studio_id` e todas
  as consultas são filtradas pelo estúdio da sessão. O esquema Postgres/Supabase alternativo com
  RLS e políticas de Storage está em [`supabase/schema.sql`](supabase/schema.sql).
- **Auth:** OTP local por e-mail (código no log/tela em desenvolvimento). Em produção, conectar
  Supabase Auth (magic link/OTP) ou provedor de e-mail e remover `INKFLOW_SHOW_DEV_CODE`.
- **Arquivos:** os desenhos enviados ficam na tabela `Upload` do Postgres (funciona em
  serverless, sem disco local); servidos só para membros do estúdio pela rota
  `/api/assets/[id]/file`. No cliente, as imagens do snapshot vão embutidas em data URL — a
  página pública não consulta tabelas nem expõe storage.
- **Limites de plano no servidor:** Fundador/Solo 50 projetos ativos, 300 desenhos, 1 usuário;
  Pro 500/1.000; Studio 2.000/3.000/5. Cobrança manual no beta (Pix/link de pagamento).

## Deploy (GitHub + Vercel)

- **Produção:** https://inkflow-chi-jade.vercel.app — link público de demonstração em
  `/q/demo`; login demo `demo@inkflow.app` (o código OTP aparece na tela).
- **Repositório:** `https://github.com/denisbraguin45-jpg/inkflow` (público, branch `main`).
- **Vercel:** projeto `inkflow` em `gmastrillos-projects`, com Neon (`inkflow-db`) criado pelo
  Marketplace. `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` vêm da integração Neon;
  `AUTH_SECRET` e `INKFLOW_SHOW_DEV_CODE=1` foram adicionados nos ambientes Production, Preview e
  Development. `APP_URL` é opcional (sem ele o app usa `VERCEL_PROJECT_PRODUCTION_URL`).
- **Build:** `npm install` roda `prisma generate` e o build roda `prisma generate && next build`;
  o engine do Prisma entra no bundle via `outputFileTracingIncludes` em `next.config.ts`.
- **Deploy pela CLI:** `cd inkflow && vercel deploy --prod --yes`. O repositório GitHub ainda não
  está conectado ao projeto Vercel (a conta Vercel não tem acesso ao GitHub
  `denisbraguin45-jpg`); para deploy automático a cada push, conecte o repositório em
  Vercel → Settings → Git.
- **Banco de produção:** `prisma db push` e `bun prisma/seed.ts` com o `DATABASE_URL_UNPOOLED`
  criam as tabelas e os dados de demonstração. Os uploads ficam na tabela `Upload` do Postgres.

## Rotas principais

| Rota | Função |
| --- | --- |
| `/login` | Entrada por e-mail + código OTP e botão de estúdio demo |
| `/dashboard` | Cards e listas de acompanhamento |
| `/projects` · `/projects/[id]` | Lista/criação e editor 3D + orçamento |
| `/library` | Upload, busca, categorias, favoritos e exclusão |
| `/quotes` · `/quotes/[id]` | Orçamentos, link, regenerar e revogar |
| `/clients` | Cadastro rápido de clientes |
| `/settings` | Estúdio, valores e multiplicadores |
| `/q/[token]` | Página pública do cliente (sem login) |
| `/api/auth/*` | `request`, `verify`, `logout` |
| `/api/projects/*` | Salvar/excluir projeto e gerar orçamento/link |
| `/api/quotes/[id]` | `regenerate` e `revoke` |
| `/api/public/[token]` | `approve` e `request_change` |
| `/api/assets*` · `/api/clients` · `/api/settings` | Biblioteca, clientes e configurações |

## Fora do MVP (conforme o plano)

Fotorrealismo de pele/AR, IA de desenho/remoção de fundo, agenda/estoque/financeiro/NF-e,
convites e permissões granulares, biblioteca compartilhada, white-label/domínio próprio,
assinatura automática com cartão, app nativo, colaboração em tempo real, chat e push.

## Limitações conhecidas do beta local

- OTP local por e-mail (código na tela/log com `INKFLOW_SHOW_DEV_CODE=1`); para produção real,
  conectar um provedor de e-mail e remover essa variável. O SQL com RLS para Supabase está em
  `supabase/schema.sql`.
- O modelo é uma escultura realista em estilo manequim de gesso (não fotorrealista e sem texturas
  de pele/cabelo): serve para decisão de tamanho, posição e preço, como definido no plano. A malha
  vem do MakeHuman/MPFB2 (CC0) e não foi copiada do site de referência.
- JPG tem fundo branco removido por limiar de cor (236/205); PNG transparente é o formato ideal.
- Regeneração de decalques é feita ao mudar o corpo/soltar controles; articulações muito curvas
  podem exigir ajuste de tamanho/inclinação.
- Sem envio automático de e-mail/WhatsApp: o link e a mensagem são abertos pelo tatuador.
