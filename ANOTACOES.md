# ANOTACOES.md

> **Aviso importante:** o conteúdo deste arquivo é **contexto** sobre o estado do
> site e **notas de trabalho** acumuladas por IAs e colaboradores. **NÃO é verdade
> absoluta.** São hipóteses e observações que valiam no momento em que foram
> escritas e que podem estar desatualizadas ou incorretas. **Sempre verifique**
> antes de depender de qualquer informação aqui registrada.

## Como usar este arquivo

- Este é um documento **vivo**: qualquer IA ou colaborador pode registrar aqui o
  estado atual do site, hipóteses de trabalho, problemas conhecidos e tudo que
  julgar relevante para o contexto futuro.
- As notas devem ser **datadas** e redigidas como **entendimento atual**, não como
  garantias ou promessas.
- Prefira **acrescentar** notas datadas a reescrever o histórico. Se uma informação
  antiga ficou incorreta, acrescente uma nota nova corrigindo e, se útil, marque a
  antiga como superada.
- Se algo for incerto, **diga que é incerto** na própria nota. Não registre como
  fato o que não foi confirmado.
- Nada aqui substitui a verificação direta no código, no painel da Vercel, no
  painel do Supabase ou nos logs de produção.

## Estado atual — stack e deploy

> Observações gerais; confirmar sempre contra o estado real do projeto.

- **Deploy:** Vercel. Produção na branch `main`; previews na branch `develop`.
- Redeploys de produção/preview **às vezes precisam ser feitos SEM build cache**
  para reinstalar dependências nativas (ex.: binários do `sharp`). O
  `Skipping build cache` no log indica que o cache foi ignorado.
- **Runtime:** produção observada rodando em **Node.js 24**. O CI foi ajustado para
  **Node.js 22** (requisito do `@supabase/supabase-js` novo, que usa WebSocket
  nativo). Há, portanto, divergência de versão de Node entre CI (22) e produção
  (24) — ver dívidas técnicas.

## Problemas conhecidos e hipóteses

### sharp (processamento de imagem) — HTTP 500 em produção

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

### Banco / Supabase

- Há um **único projeto Supabase** (não existe staging separado).
- A tabela `feedback` mantém os **grants default do Postgres** (anon/authenticated
  com privilégios amplos); quem restringe de fato é o **RLS** (só há política de
  INSERT próprio). **Observação para revisar futuramente** o excesso de privilégio
  dos grants.
- **Migrations são aplicadas MANUALMENTE** no painel do Supabase; elas **não rodam
  automaticamente**.

### Caixa de feedback

- Usa a tabela `feedback` + um **bucket de Storage PRIVADO** chamado
  `feedback-anexos` (criado manualmente no painel).
- Os anexos são entregues **somente por URL assinada**, com download forçado.

### E-mail / Brevo

- A confirmação de e-mail e a notificação de professor dependem de **configuração no
  painel** (ex.: `BREVO_API_KEY` e afins), que fica **fora do repositório**.

## Dívidas técnicas e pontos de atenção (notas, não ordens)

- **Next.js 13.5.1** tem aviso de vulnerabilidade de segurança — considerar upgrade.
- Há **vulnerabilidades reportadas pelo `npm audit`** — revisar.
- O **CI usa `npm install` (não `npm ci`)** porque o lock esteve defasado.
  Agora que o lock foi regenerado, **reavaliar voltar para `npm ci`**.
- **Alinhar a versão do Node** entre CI (22) e produção (24).
- A mensagem de recuperação de senha (`código inválido ou expirado`) **pode
  confundir** quando o e-mail é digitado errado — considerar mensagem mais clara.

## Histórico de decisões / notas (datadas)

> Acrescente novas entradas no topo desta lista, sempre com data.

- **2026-12-09** — Externalizado o `sharp` no `next.config.js`
  (`experimental.serverComponentsExternalPackages: ['sharp']`) como hipótese de
  causa raiz do 500 `Could not load the "sharp" module using the linux-x64 runtime`
  em produção. As camadas anteriores (optionalDependencies, lockfile regenerado,
  `vercel.json` installCommand) instalavam o binário no build, mas ele não aparecia
  na função serverless em runtime; a hipótese é que o webpack bundlava o módulo
  nativo em vez de traceá-lo. **A confirmar** após redeploy sem cache.
- **2026-12-09** — Criado este arquivo (`ANOTACOES.md`) como registro vivo do estado
  do site e das hipóteses de trabalho.
