# INKFLOW — simulador 3D e orçamento para estúdios de tatuagem

Simulador 3D de tatuagem + orçamento para tatuadores autônomos e estúdios pequenos.

> O INKFLOW mostra a tatuagem no corpo antes da agulha encostar a pele — e transforma essa
> simulação em um orçamento profissional em minutos.

Produção: https://inkflow-chi-jade.vercel.app

## Rodar localmente

Pré-requisitos: Node.js 20+ (com npm) e um Postgres (Neon, Supabase ou local).

```bash
git clone https://github.com/denisbraguin45-jpg/inkflow.git
cd inkflow
npm install                 # instala as dependências e gera o client do Prisma
cp .env.example .env        # preencha DATABASE_URL e AUTH_SECRET
npm run setup               # prisma generate + db push + seed de demonstração
npm run dev                 # http://127.0.0.1:3001
```

- `AUTH_SECRET`: use uma chave longa e aleatória (ex.: `openssl rand -base64 32`).
- `DATABASE_URL`: URL do Postgres. No Neon, use a connection string com `sslmode=require`.
- `RESEND_API_KEY` e `MAIL_FROM` são opcionais: sem eles o envio de e-mail fica desligado e o
  administrador copia os links de convite/redefinição no painel `/admin`.

**Acesso demo:** na tela de login, clique em *Entrar no estúdio de demonstração*
(`demo@inkflow.app`, somente leitura).

**Link público demo:** `http://127.0.0.1:3001/q/demo` (abre sem login).

## Landing, acesso controlado e administração

- Área pública: `/` (landing), `/login`, `/solicitar-acesso`, `/recuperar-senha`, `/termos`,
  `/privacidade` e `/convite/[token]` (ativação de convite/aprovação, uso único).
- Área privada (usuário aprovado): `/app`, `/app/simulator`, `/app/projects`, `/app/clients`,
  `/app/quotes`, `/app/settings` e `/app/library`. Links antigos na raiz redirecionam.
- Administração (papel `super_admin`): `/admin`, `/admin/solicitacoes`, `/admin/usuarios`,
  `/admin/convites`. Aprovar, rejeitar, suspender, reativar, alterar plano, gerar link e excluir.
- Login por e-mail e senha (scrypt), sessão JWT httpOnly de 30 dias, recuperação de senha por
  e-mail (Resend) e verificação de e-mail pelo link de uso único.
- Primeiro administrador (procedimento de backend, nunca pelo navegador):

```bash
ADMIN_EMAIL="voce@exemplo.com" node scripts/bootstrap-access.mjs --approve-existing
# imprime um link de uso único para definir a senha (7 dias)
```

  Abra o link em `/convite/[token]` e crie a senha. Para definir a senha direto pelo terminal,
  use `ADMIN_PASSWORD="SuaSenha123"` junto com `ADMIN_EMAIL`.
- Convites e links de redefinição guardam apenas o hash do token, com prazo, uso único e revogação.
- Estados de acesso: `pending`, `approved`, `rejected`, `suspended`, validados no servidor e no banco.
- Planos: `trial` (Free/Trial), `starter`, `pro`, `studio`, `enterprise` (e `founder` legado).
  A cobrança é manual; não há cobrança automática.

### Fluxo para um novo usuário

1. A pessoa pede acesso em `/solicitar-acesso` (status `pending`).
2. O administrador aprova em `/admin/solicitacoes` (gera link de ativação) ou cria um convite
   em `/admin/convites`.
3. A pessoa abre o link, cria a senha e entra em `/app`. O estúdio dela é criado nesse momento,
   com plano `trial`.

Scripts: `dev`, `build`, `start`, `typecheck`, `test`, `db:push`, `db:seed`, `setup`.

## O que está implementado (seção 2 do plano)

| Área | Entrega |
| --- | --- |
| Editor 3D | Escultura realista masculina e feminina (malha MakeHuman/MPFB2 CC0, 13.380 vértices), morph targets reais de gênero, massa e musculatura + targets de forma que deixam o corpo feminino mais curvilíneo (busto, cintura, quadril, glúteos) e o masculino em V (ombros, peito, costas, braços), rosto mais suave e altura em escala real, presets Magro/Atlético/Plus e sliders contínuos, 5 tons de pele (porcelana a retinta), rotação 360°, zoom, pan, reset, 12 regiões de câmera, aplicação por clique com raycast, decalque projetado na malha (`DecalGeometry`) preso ao triângulo da malha, controles de largura/altura em cm, rotação, inclinação, opacidade, duplicar, ocultar, excluir, camadas (até 10), salvar/reabrir, exportar PNG |
| Biblioteca | Upload PNG/JPG até 10 MB, redimensionamento para até 2.048 px, remoção de fundo branco de JPG por limiar, categorias, favoritos, busca, exclusão (bloqueada se o desenho estiver aplicado), biblioteca isolada por estúdio |
| Orçamento | Cliente, região, dimensões, estilo, complexidade, horas, sessões, observações, validade; cálculo `horas × valor/hora × complexidade × estilo × região` com piso no valor mínimo; valor final editável; link público com token e botão WhatsApp |
| Página do cliente | `/q/[token]` sem login e sem conta; corpo 3D interativo com as tatuagens; resumo da proposta; Aprovar, Solicitar alteração (texto) e Falar no WhatsApp; status refletido no painel |
| Painel | Cards de projetos ativos, enviados, aprovados, alterações solicitadas e faturamento estimado do mês; listas de projetos, clientes, orçamentos e biblioteca; configurações do estúdio e dos multiplicadores |
| Conta e multiempresa | Login por e-mail e senha (scrypt), sessão JWT httpOnly de 30 dias, solicitação de acesso e aprovação pelo administrador, estúdio criado na ativação, `studio_id` em todas as tabelas de domínio, checagem de estúdio em toda consulta/mutação, papéis `super_admin`/`user`, limites de plano aplicados no servidor |
| Administração | Painel `/admin` com solicitações, usuários (aprovar, rejeitar, suspender, reativar, plano, novo link, excluir) e convites (criar, copiar link, revogar), com registro de ações (`AdminLog`) e limite de tentativas de login |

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
  (`scripts/build-body-asset.mjs`) converte os arquivos originais em `public/models/body.bin`;
  origem e licença estão em `public/models/LICENSE.md`. Em runtime (`src/lib/bodyMorph.ts`) os
  pesos são interpolados de forma bilinear, os vértices recebem os deltas e a malha é normalizada
  para a altura escolhida (pés em y = 0). Cada tatuagem guarda **triângulo + coordenadas
  baricêntricas** (`faceIndex`, `baryU/V/W`), largura/altura em cm, rotação, inclinação e
  opacidade. O ponto e a normal são recalculados na geometria já com morphs, então o decalque
  acompanha mudanças de corpo, gênero e altura e mantém o tamanho em cm. Duplicar desloca a
  âncora no plano do triângulo. Articulações extremas ainda pedem ajuste manual de inclinação.
- **Backend:** Prisma + Postgres (Neon na Vercel). Toda tabela de domínio tem `studio_id` e todas
  as consultas são filtradas pelo estúdio da sessão. O esquema Postgres/Supabase alternativo com
  RLS e políticas de Storage está em [`supabase/schema.sql`](supabase/schema.sql).
- **Auth:** senha com scrypt (`src/lib/access.ts`), sessão JWT httpOnly de 30 dias (`src/lib/auth.ts`),
  tokens de convite/redefinição guardados como hash SHA-256. Envio de e-mail pelo Resend quando
  `RESEND_API_KEY` está configurada; sem a chave, os links ficam disponíveis no painel admin.
- **Arquivos:** os desenhos enviados ficam na tabela `Upload` do Postgres (funciona em
  serverless, sem disco local); servidos só para membros do estúdio pela rota
  `/api/assets/[id]/file`. No cliente, as imagens do snapshot vão embutidas em data URL — a
  página pública não consulta tabelas nem expõe storage.
- **Limites de plano no servidor:** Free/Trial 5 projetos ativos / 20 desenhos / 1 usuário;
  Starter 50/300/1; Pro 500/1.000/3; Studio 2.000/3.000/5; Enterprise sob consulta; Fundador 50/300/1.
  Cobrança manual no beta (Pix/link de pagamento).

## Deploy (GitHub + Vercel)

- **Produção:** https://inkflow-chi-jade.vercel.app — link público de demonstração em `/q/demo`;
  login demo pelo botão *Entrar no estúdio de demonstração* na tela `/login`.
- **Repositório:** `https://github.com/denisbraguin45-jpg/inkflow` (público, branch `main`).
- **Vercel:** projeto `inkflow` em `gmastrillos-projects`, com Neon (`inkflow-db`) criado pelo
  Marketplace. `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` vêm da integração Neon;
  `AUTH_SECRET` foi adicionado nos ambientes Production, Preview e Development. `APP_URL` é
  opcional (sem ele o app usa `VERCEL_PROJECT_PRODUCTION_URL`). `RESEND_API_KEY` e `MAIL_FROM`
  são opcionais.
- **Build:** `npm install` roda `prisma generate` e o build roda `prisma generate && next build`;
  o engine do Prisma entra no bundle via `outputFileTracingIncludes` em `next.config.ts`.
- **Deploy pela CLI:** `cd inkflow && npx vercel deploy --prod --yes`. O repositório GitHub ainda
  não está conectado ao projeto Vercel; um push em `main` não publica sozinho até conectar em
  Vercel → Settings → Git.
- **Banco de produção:** `npx prisma db push` e `npm run db:seed` com `DATABASE_URL` (unpooled)
  criam as tabelas e os dados de demonstração. Os uploads ficam na tabela `Upload` do Postgres.

## Rotas principais

| Rota | Função |
| --- | --- |
| `/` | Landing page pública |
| `/login` | Entrada por e-mail + senha e botão de estúdio demo |
| `/solicitar-acesso` | Pedido público de acesso (aguarda aprovação) |
| `/recuperar-senha` | Pedido de redefinição de senha por e-mail |
| `/convite/[token]` | Ativação de conta/convite e criação de senha |
| `/termos` · `/privacidade` | Termos de uso e política de privacidade |
| `/app` | Painel com cards e listas de acompanhamento |
| `/app/projects` · `/app/projects/[id]` | Lista/criação e editor 3D + orçamento |
| `/app/simulator` | Abre o editor do projeto mais recente |
| `/app/library` | Upload, busca, categorias, favoritos e exclusão |
| `/app/quotes` · `/app/quotes/[id]` | Orçamentos, link, regenerar e revogar |
| `/app/clients` | Cadastro rápido de clientes |
| `/app/settings` | Estúdio, valores, multiplicadores e plano |
| `/admin` · `/admin/solicitacoes` · `/admin/usuarios` · `/admin/convites` | Painel do `super_admin` |
| `/q/[token]` | Página pública do cliente (sem login) |
| `/api/auth/*` | `login`, `demo`, `logout`, `forgot`, `reset`, `activate` |
| `/api/access-requests` | Criação pública de solicitação de acesso |
| `/api/admin/*` | Ações administrativas (somente `super_admin`) |
| `/api/projects/*` | Salvar/excluir projeto e gerar orçamento/link |
| `/api/quotes/[id]` | `regenerate` e `revoke` |
| `/api/public/[token]` | `approve` e `request_change` |
| `/api/assets*` · `/api/clients` · `/api/settings` | Biblioteca, clientes e configurações |

## Fora do MVP (conforme o plano)

Fotorrealismo de pele/AR, IA de desenho/remoção de fundo, agenda/estoque/financeiro/NF-e,
permissões granulares, biblioteca compartilhada, white-label/domínio próprio, assinatura
automática com cartão, app nativo, colaboração em tempo real, chat e push.

## Limitações conhecidas do beta

- Sem `RESEND_API_KEY`/`MAIL_FROM`, nenhum e-mail é enviado: o administrador copia o link de
  aprovação/convite no painel e o de redefinição não é exibido. O app funciona normalmente.
- O modelo é uma escultura realista em estilo manequim de gesso (não fotorrealista e sem texturas
  de pele/cabelo): serve para decisão de tamanho, posição e preço, como definido no plano. A malha
  vem do MakeHuman/MPFB2 (CC0) e não foi copiada do site de referência.
- A demonstração é somente leitura (escritas retornam 403 para `demo@inkflow.app`).
- JPG tem fundo branco removido por limiar de cor (236/205); PNG transparente é o formato ideal.
- Regeneração de decalques é feita ao mudar o corpo/soltar controles; articulações muito curvas
  podem exigir ajuste de tamanho/inclinação.
- Sem envio automático de WhatsApp: o link e a mensagem são abertos pelo tatuador.
