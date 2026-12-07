# Apleide

Plataforma educacional de jogos voltada para alfabetização e ensino fundamental.
O objetivo é tornar o aprendizado divertido, com jogos pensados para professores e
alunos e acessibilidade para lousas interativas.

## O que é

Apleide é uma aplicação web onde alunos jogam atividades educacionais (texto lacunado,
texto fatiado, loteria de leitura, entre outras) enquanto professores e administradores
gerenciam usuários e acompanham o progresso.

## Stack

- **Next.js 13.5.1** (App Router) + **TypeScript** + **React 18**
- **Supabase** como backend (autenticação, banco de dados PostgreSQL)
- **Tailwind CSS** + **Radix UI / shadcn** para a interface
- Deploy via **Vercel** (Next.js detectado automaticamente; sem arquivo de configuração de deploy)

## Estrutura de pastas

- `app/` — rotas do App Router (admin, api, cadastro, conteudo, dashboard, jogar/[slug], login, perfil, sobre, layout e página inicial)
- `components/GameUI/` — chrome dos jogos (GameShell orquestra pontuação e conclusão)
- `components/games/` — implementações concretas dos jogos
- `components/site/` — Navbar, Footer e logo
- `components/ui/` — primitivos shadcn (button, input, skeleton, etc.)
- `lib/` — contexto de autenticação, utilitários, tipos e integração com Supabase (`lib/supabase/`)
- `hooks/` — hooks React (ex.: `use-games.ts`)
- `supabase/` — schema e migrações do banco
- `audios/` — assets de áudio de origem (feedback); os arquivos servidos ao navegador em tempo de execução ficam em `public/sounds/`
- `public/` — arquivos estáticos servidos pelo Next.js; `public/sounds/` contém os mp3s de feedback referenciados por `lib/audio.ts` como `/sounds/*.mp3`

## Desenvolvimento

```bash
npm install
npm run dev
```

Variáveis de ambiente esperadas em tempo de execução:
`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Fluxo de trabalho e convenções

Consulte [AGENTS.md](./AGENTS.md) para o fluxo de branches (`main`/`develop`/`issue/*`),
a convenção de identidade de commits e as observações sobre itens manuais / fora de escopo.
