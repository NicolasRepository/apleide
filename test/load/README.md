# Testes de carga (load testing) — Apleide

Este diretório tem duas camadas de verificação de concorrência:

1. **`concurrency.test.ts` (automático, roda no `npm test`)** — dispara 100
   invocações simultâneas dos handlers de API em processo, com o Supabase
   mockado, e verifica que todas resolvem com o status esperado, que não há
   estado compartilhado vazando entre requisições e que uma falha isolada não
   derruba as demais. É rápido, determinístico e roda offline.

2. **Teste de carga HTTP real (manual, descrito abaixo)** — mede o
   comportamento de um servidor de verdade sob ~100 usuários simultâneos. Exige
   um servidor de pé e variáveis de ambiente reais do Supabase, por isso é
   complementar e **não roda no CI nem foi executado no ambiente offline de
   desenvolvimento deste lote**.

> Importante: os testes automáticos deste repositório foram **escritos mas não
> executados** no ambiente de entrega, porque o registro npm estava bloqueado e
> não foi possível instalar o Vitest nem as demais dependências. Rode
> `npm install` e depois `npm test` em um ambiente com acesso ao registro para
> validá-los.

## Pré-requisitos do teste de carga real

- Node.js instalado.
- Variáveis de ambiente configuradas (`.env.local`):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (para as rotas de administração)
- Servidor rodando. Para um teste mais fiel ao ambiente de produção, use o
  build de produção:

  ```bash
  npm run build
  npm run start   # sobe em http://localhost:3000
  ```

  (Para testes rápidos de desenvolvimento, `npm run dev` também funciona, mas
  os números não refletem o desempenho de produção.)

## Opção A — autocannon (mais simples)

Instale e rode apontando para os endpoints principais, com 100 conexões
simultâneas por 30 segundos:

```bash
npx autocannon -c 100 -d 30 http://localhost:3000/
npx autocannon -c 100 -d 30 http://localhost:3000/dashboard
npx autocannon -c 100 -d 30 http://localhost:3000/api/dashboard
```

O `-c 100` representa os ~100 usuários simultâneos pedidos. Observe
`2xx`, latência (p97_5/p99) e `non-2xx` no relatório. O alvo é zero erros de
servidor (5xx) e latência estável ao longo da janela.

## Opção B — k6 (cenários mais ricos)

Crie um arquivo `test/load/k6-script.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 100, // 100 usuários virtuais simultâneos
  duration: '30s',
};

const BASE = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const home = http.get(`${BASE}/`);
  check(home, { 'home 200': (r) => r.status === 200 });

  const dashboard = http.get(`${BASE}/api/dashboard`);
  check(dashboard, { 'dashboard 200': (r) => r.status === 200 });

  sleep(1);
}
```

Execute:

```bash
BASE_URL=http://localhost:3000 k6 run test/load/k6-script.js
```

Avalie `http_req_failed` (deve ficar próximo de 0%) e `http_req_duration`
(p95). Para exercitar rotas autenticadas (ex.: `POST /api/progress`), inclua no
script um `Authorization: Bearer <token>` com um access token válido obtido de
uma sessão de teste do Supabase.

## O que observar

- **Erros 5xx**: qualquer `500` sob carga indica estado compartilhado inseguro
  ou esgotamento de conexões — investigar.
- **Latência estável**: a latência não deve crescer sem parar durante a janela
  (sinal de fila/vazamento).
- **Limites do Supabase**: o gargalo real costuma ser o pool de conexões do
  Postgres/Supabase, não o Next.js. Ajuste o plano/pooler conforme o resultado.
