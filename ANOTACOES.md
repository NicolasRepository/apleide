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

- **2026-12-11** — Entendimento atual (FEAT-002 do lote
  `issue/feedback-titulo-abas-filtro`): o painel de feedbacks da administração foi
  **movido para dentro de `/admin`** como **abas** (`components/ui/tabs.tsx`):
  **Usuários** (gestão de usuários, intacta) e **Feedbacks** (listagem). O título do
  feedback (coluna obrigatória criada no FEAT-001, limite 150, migration
  `20261011000000_feedback_add_title.sql` aplicada **MANUALMENTE** no Supabase com
  backfill das linhas antigas) agora aparece na listagem admin. A listagem foi
  redesenhada para ser **mais espaçada e em cards** (`components/admin/FeedbackPanel.tsx`),
  com o **título em cima da descrição** (ambos renderizados como filhos React, sem
  `dangerouslySetInnerHTML`), mais categoria, badge de status + Select de troca de
  status, nome/e-mail do remetente, data e o botão "Baixar anexo" quando há anexo. Foi
  adicionado um **filtro de status** (Todos/Novo/Lido/Resolvido, padrão Todos) feito no
  **cliente** sobre a lista já carregada (a lista admin é pequena, vem inteira num único
  GET e a rota não aceita query params, então filtrar no cliente evita mexer no contrato
  da API e mantém a UI instantânea). A rota autônoma **`/admin/feedback` foi removida**
  (`app/admin/feedback/page.tsx` + teste) e o **link do Navbar** para ela também, já que
  os feedbacks agora vivem só dentro de `/admin`. As rotas de API de admin
  (`GET /api/admin/feedback`, `PATCH .../[id]`, `GET .../[id]/anexo`) continuam **iguais**
  e são reusadas com `credentials: 'same-origin'`; apenas o `SELECT` da listagem passou a
  incluir `title`. Gating de admin (`usuario_admin`), guarda CSRF, bucket privado com
  download via URL assinada e higiene de erros preservados.
- **2026-12-09** — Entendimento atual: a saga do `sharp` foi resolvida
  **REMOVENDO o `sharp` do caminho de request** (Opção B). Depois de seis tentativas
  de fazer o binário nativo `@img/sharp-linux-x64` carregar na função serverless da
  Vercel (optionalDependencies, lockfile regenerado, `installCommand`,
  `serverComponentsExternalPackages`, `outputFileTracingIncludes`), o erro
  `Could not load the "sharp" module using the linux-x64 runtime` persistia em
  `POST /api/feedback`. Em vez de insistir em mais um workaround de deploy/tracing,
  tiramos a dependência: não há mais `import sharp` nas rotas, nem `sharp` em
  `package.json`/`optionalDependencies`, nem `outputFileTracingIncludes`/
  `serverComponentsExternalPackages` em `next.config.js`.
  - **Nova postura por rota (decidida pela forma de ENTREGA do arquivo):**
    - **Feedback** (`app/api/feedback/route.ts`): o anexo de imagem passa a guardar
      os **bytes originais** validados por magic byte, exatamente como o PDF já fazia.
      O bucket `feedback-anexos` é **PRIVADO** e o anexo só é entregue por URL
      assinada de vida curta com download forçado (`Content-Disposition: attachment`,
      ver `app/api/admin/feedback/[id]/anexo/route.ts`); como nunca renderiza inline
      na origem do site, não há vetor de execução inline. O re-encode para WEBP era
      **defesa em profundidade, não o controle primário**, então removê-lo não
      reintroduz o risco. Tipo/extensão vêm do magic byte (`image/jpeg`→`.jpg`,
      `image/png`→`.png`, `image/gif`→`.gif`, `image/webp`→`.webp`); cap de 10 MB
      mantido; os limites de dimensão/pixel (que só serviam ao decode do sharp) foram
      removidos.
    - **Lotoleitura** (`app/api/conteudo/lotoleitura-upload/route.ts`): o bucket
      `lotoleitura-images` é **PÚBLICO** e a URL é renderizada **INLINE** no jogo, por
      isso a imagem **não** foi transformada em download-only. A base de segurança
      para o serving inline é a **allowlist estrita por magic byte**
      (JPEG/PNG/GIF/WEBP; **SVG rejeitado**) somada ao **cap de tamanho** (5 MB):
      formatos raster permitidos não executam script num `<img>`. Guardamos os bytes
      originais validados com o contentType detectado. **Trade-off explícito:** sem o
      re-encode, o **EXIF e demais metadados passam a ser RETIDOS** e não há
      recompressão dos pixels.
  - **Preservado em ambas as rotas:** validação por magic byte, rejeição de SVG, cap
    de tamanho, upload server-side (service-role) e higiene de erros (`console.error`
    no servidor + mensagem genérica em português ao cliente, sem vazar erro bruto do
    provedor).
  - **Supera** as notas de `sharp` abaixo (outputFileTracingIncludes,
    serverComponentsExternalPackages): não dependemos mais de carregar o binário
    nativo na Vercel. O `ci.yml` voltou a `npm install` simples (as flags
    `--include=optional --os=linux --cpu=x64` só existiam para o binário do sharp).
  - **A confirmar no próximo deploy:** `POST /api/feedback` com anexo de imagem
    retornando 200 (sem o 500 `Could not load the "sharp" module`) e o upload do
    Lotoleitura retornando 200 com a imagem renderizando inline no jogo.
- **2026-12-09**: Forçado o binário nativo do `sharp` para dentro das funções
  serverless via `experimental.outputFileTracingIncludes` no `next.config.js` e
  removido o `installCommand` do `vercel.json`.
  - **Causa raiz (confirmada por evidência):** o `@img/sharp-linux-x64` é carregado
    por um `require` dinâmico cujo nome do pacote é montado em runtime a partir de
    `process.platform`/`arch`/`libc`. O tracing estático do `@vercel/nft` não enxerga
    esse require, então o `.node` fica presente no build mas ausente na função em
    runtime, gerando o 500 `Could not load the "sharp" module using the linux-x64
    runtime`.
  - **Fix aplicado:** `outputFileTracingIncludes` mapeando `/api/feedback` e
    `/api/conteudo/lotoleitura-upload` para globs que incluem
    `node_modules/@img/sharp-linux-x64`, `node_modules/@img/sharp-libvips-linux-x64`
    e `node_modules/sharp`, forçando o binário para dentro de cada função. Mantido o
    `serverComponentsExternalPackages: ['sharp']`. Removido o `installCommand` do
    `vercel.json` (o segundo `npm install --os=linux --cpu=x64 sharp` por cima da
    árvore já resolvida é não-determinístico e desnecessário agora que o lockfile
    está completo); a Vercel volta ao install padrão dirigido pelo `package-lock.json`.
  - **Relação com a hipótese anterior:** isto supera a nota de 2026-12-09 que
    apostava apenas no `serverComponentsExternalPackages`. Aquela mudança só tira o
    `sharp` do bundle do webpack; não garante que o binário `@img` seja traceado para
    dentro da função. As duas convivem.
  - **A confirmar no próximo deploy sem cache.** Sinais de verificação: no log de
    build, um único install dirigido pelo lockfile (sem a segunda linha
    `npm install --os=linux --cpu=x64 sharp`); `POST /api/feedback` com anexo de
    imagem retornando 200 em vez de 500; upload do Lotoleitura
    (`/api/conteudo/lotoleitura-upload`) com imagem retornando 200; ausência da
    mensagem `Could not load the "sharp" module` nos logs de runtime.
- **2026-12-09** — Externalizado o `sharp` no `next.config.js`
  (`experimental.serverComponentsExternalPackages: ['sharp']`) como hipótese de
  causa raiz do 500 `Could not load the "sharp" module using the linux-x64 runtime`
  em produção. As camadas anteriores (optionalDependencies, lockfile regenerado,
  `vercel.json` installCommand) instalavam o binário no build, mas ele não aparecia
  na função serverless em runtime; a hipótese é que o webpack bundlava o módulo
  nativo em vez de traceá-lo. **A confirmar** após redeploy sem cache.
- **2026-12-09** — Criado este arquivo (`ANOTACOES.md`) como registro vivo do estado
  do site e das hipóteses de trabalho.
- **2026-12-11** — Feedback ganhou **título obrigatório** (FEAT-001 do lote
  `issue/feedback-titulo-abas-filtro`). Nova coluna `title TEXT NOT NULL CHECK
  (char_length(title) <= 150)` na tabela `feedback`. Migration
  `supabase/migrations/20261011000000_feedback_add_title.sql` (idempotente e não
  destrutiva: ADD COLUMN IF NOT EXISTS -> backfill `'Sem título'` nas linhas
  antigas -> SET NOT NULL -> CHECK `feedback_title_len` protegida por bloco DO)
  precisa ser aplicada **MANUALMENTE** no painel do Supabase; o backfill só
  existe para permitir o NOT NULL numa tabela já populada, pois novos envios
  sempre trazem um título real. O limite de 150 caracteres é idêntico no CHECK do
  banco, no `MAX_TITLE_LENGTH` da rota `app/api/feedback/route.ts` e no `MAX_TITLE`
  do formulário `app/feedback/page.tsx` (input obrigatório acima da mensagem). A
  exibição do título na listagem admin fica para o FEAT-002.
