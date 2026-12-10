# Problemas conhecidos e hipóteses

## sharp (processamento de imagem) — HTTP 500 em produção

- `sharp` é usado em `app/api/feedback/route.ts` e
  `app/api/conteudo/lotoleitura-upload/route.ts` (ambos com `import sharp from 'sharp'`
  no topo do módulo).
- Histórico de **HTTP 500** em `POST /api/feedback` com a mensagem
  `Could not load the "sharp" module using the linux-x64 runtime`: o binário nativo
  linux-x64 estava ausente na função serverless em runtime.
- Correções aplicadas **em camadas** (cada uma foi uma tentativa; a última é a
  hipótese de raiz):
  1. `optionalDependencies` com `@img/sharp-linux-x64@0.33.5` e
     `@img/sharp-libvips-linux-x64@1.0.4` no `package.json`.
  2. `package-lock.json` regenerado para incluir `sharp` + os binários `@img`.
  3. `vercel.json` com `installCommand` forçando a instalação da plataforma.
  4. **Externalizar o `sharp` no `next.config.js`** via
     `experimental.serverComponentsExternalPackages: ['sharp']` (Next 13.5.1).
     Hipótese de raiz: o webpack do Next bundlava o `sharp` dentro da função
     serverless em vez de tracear o `node_modules/sharp` real com o binário de
     plataforma. Externalizar faz o módulo nativo ser tracado corretamente.
- Observação: o `package-lock.json` ficou **defasado por um tempo** (sem `sharp`) e
  precisou ser regenerado manualmente com `npm install` numa máquina com acesso ao
  registro npm.

## Banco / Supabase

- Há um **único projeto Supabase** (não existe staging separado).
- A tabela `feedback` mantém os **grants default do Postgres** (anon/authenticated
  com privilégios amplos); quem restringe de fato é o **RLS** (só há política de
  INSERT próprio). **Observação para revisar futuramente** o excesso de privilégio
  dos grants.
- **Migrations são aplicadas MANUALMENTE** no painel do Supabase; elas **não rodam
  automaticamente**.

## Caixa de feedback

- Usa a tabela `feedback` + um **bucket de Storage PRIVADO** chamado
  `feedback-anexos` (criado manualmente no painel).
- Os anexos são entregues **somente por URL assinada**, com download forçado.

## E-mail / Brevo

- A confirmação de e-mail e a notificação de professor dependem de **configuração no
  painel** (ex.: `BREVO_API_KEY` e afins), que fica **fora do repositório**.
