# Testes — Apleide

Suíte de testes com **Vitest** + **Testing Library** + **jsdom**.

## Como rodar

```bash
npm install     # instala as devDependencies de teste (Vitest etc.)
npm test        # vitest run (uma passada)
npm run test:watch
```

> Estes testes foram **escritos mas NÃO executados** no ambiente de entrega:
> o registro npm estava bloqueado (HTTP 403) e não foi possível instalar o
> Vitest nem restaurar o `node_modules`. A validação por execução
> (`npm run typecheck` / `lint` / `build` / `test`) precisa ser feita em um
> ambiente com acesso ao registro. O código foi revisado manualmente para que
> imports, mocks e tipos estejam corretos.

## Convenções

- **Nome dos arquivos**: `*.test.ts` / `*.test.tsx`.
- **Localização**: colocados ao lado do arquivo testado (ex.:
  `app/login/page.tsx` → `app/login/page.test.tsx`;
  `app/api/progress/route.ts` → `app/api/progress/route.test.ts`). Os testes de
  apoio (setup, helpers, carga/concorrência) ficam em `test/`.
- **Ambiente**: `jsdom` por padrão (testes de página). Os testes de handlers de
  API usam `// @vitest-environment node` no topo do arquivo.
- **Supabase**: sempre mockado (`vi.mock`). Nenhum teste acessa Supabase real.
  As variáveis de ambiente dummy são injetadas em `test/setup.ts`.

## Arquivos de apoio

- `test/setup.ts` — env dummy do Supabase + polyfills de jsdom (matchMedia,
  ResizeObserver, scrollTo, HTMLMediaElement.play/pause) + cleanup entre testes.
- `test/helpers.tsx` — `renderWithAuth`, `makeRequest` (Request com/sem Bearer)
  e `createMockSupabase` (cliente encadeável mockado).
- `test/load/` — testes de concorrência (100 requisições simultâneas) e a
  receita de teste de carga HTTP real (k6/autocannon). Veja
  `test/load/README.md`.

## Cobertura

- Uma página testada por cada `app/**/page.tsx` (render/smoke + ramos de auth
  relevantes) e por `DashboardClient`.
- Um teste de handler por `app/api/**/route.ts` (sucesso + 400/401/403/404/500).
- Lógica pura: `lib/game-utils`, `lib/supabase/auth-errors`, `lib/types`,
  `lib/icon-map`, `lib/utils`.
