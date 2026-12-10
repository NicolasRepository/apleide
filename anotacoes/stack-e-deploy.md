# Estado atual — stack e deploy

> Observações gerais; confirmar sempre contra o estado real do projeto.

- **Deploy:** Vercel. Produção na branch `main`; previews na branch `develop`.
- Redeploys de produção/preview **às vezes precisam ser feitos SEM build cache**
  para reinstalar dependências nativas (ex.: binários do `sharp`). O
  `Skipping build cache` no log indica que o cache foi ignorado.
- **Runtime:** produção observada rodando em **Node.js 24**. O CI foi ajustado para
  **Node.js 22** (requisito do `@supabase/supabase-js` novo, que usa WebSocket
  nativo). Há, portanto, divergência de versão de Node entre CI (22) e produção
  (24) — ver dívidas técnicas.
