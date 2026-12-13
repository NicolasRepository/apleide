# Histórico de decisões / notas (datadas)

> Acrescente novas entradas no topo desta lista, sempre com data.

- **2026-12-13** — Tag de "beta" nos jogos Troca-Letra e Fábrica de Palavras.
  Objetivo: sinalizar ao usuário que esses dois jogos ainda estão em
  desenvolvimento. Adicionado um badge logo abaixo do `<h1>` em
  `components/games/troca-letra/TrocaLetraSelectScreen.tsx` e
  `components/games/fabrica/FabricaSelectScreen.tsx` com o texto
  "Beta · em desenvolvimento". Estilo seguindo as convenções já usadas nos
  arquivos (Tailwind `bg-brand-100` / `text-brand-700`, `rounded-xl`, `text-xs`,
  `font-semibold`); o `<h1>` foi envolvido num `div` flex-col com `gap-2` para o
  badge ficar colado ao título sem herdar o `gap-8` do container.
  - **Decisão:** commit direto na `develop` a pedido do usuário (sobrepõe a
    seção 2 do AGENTS.md para este lote). Sem push/PR (o orquestrador cuida).
  - **Verificação:** ambiente sem acesso ao registro npm (`npm ping` → 403), sem
    `node_modules`; conforme a seção 5 do AGENTS.md, validado por revisão de
    código (badge usa tokens `brand-*` existentes no `tailwind.config.ts`; nenhum
    teste existente afirma sobre o texto do título). Confiar no CI como gate.
- **2026-12-13** — Lote `issue/steering-agents-develop`. Objetivo: fazer os
  agentes do Kiro SEMPRE lerem e seguirem o `AGENTS.md`. Três artefatos novos +
  uma atualização do guia:
  - **Steering sempre-ativo** em `.kiro/steering/projeto.md` (`inclusion: always`),
    enxuto e apontando para o `AGENTS.md` como fonte única. Instrução destacada no
    topo: antes de ler o guia e começar qualquer tarefa, posicionar-se na `develop`
    **atualizada** (`git checkout develop && git pull`), porque as regras
    autoritativas são as da `develop` (o usuário às vezes altera na `develop` sem
    promover para a `main`). Vale tanto localmente quanto em sandbox com o repo
    clonado. Não duplica o guia: só resume em bullets os pontos inegociáveis
    (fluxo de branches, identidade de commit, nota datada em `anotacoes/`).
  - **Git hook versionado** `.githooks/commit-msg` (POSIX `sh`, sem dependências):
    trava mecânica que rejeita o commit se a identidade não for exatamente
    `NicolasRepository <nicolasalmeidafaria@gmail.com>`. Como `.git/hooks` não é
    versionado, o hook mora em `.githooks/` e é ativado uma vez por clone com
    `git config core.hooksPath .githooks` (documentado em `.githooks/README.md`).
  - **Atualização do `AGENTS.md`:** nova seção 8 mencionando os dois mecanismos
    acima e como ativá-los.
  - **Decisão deliberada:** steering como ponteiro curto, não cópia — para evitar
    divergência entre o guia e o steering ao longo do tempo. Sem push/PR neste
    lote (o orquestrador cuida depois).
- **2026-12-13** — Lote `issue/next-upgrade-audit-anotacoes` (PR #66, mesclado em
  `develop`). Três mudanças, todas vindas de um checkup geral do site:
  - **Upgrade do Next.js `13.5.1` → `14.2.33`.** Motivo principal: o 13.5.1 está
    fora de suporte e é vulnerável ao **CVE-2025-29927** (authorization bypass via
    header `x-middleware-subrequest`), crítico porque `middleware.ts` protege
    `/admin` e `/conteudo`. O patch do CVE entrou em 14.2.25; ficamos acima disso.
    Escolha **deliberada pela linha 14.2.x em vez de 15.x**: mantém React 18.2.0 e
    evita as mudanças de async request APIs / caching do Next 15 — upgrade mais
    conservador, que importava porque o build não pôde ser validado no ambiente de
    agente (registro npm bloqueado) e dependeu do CI como gate. `next`,
    `eslint-config-next` e `@next/swc-wasm-nodejs` subiram juntos para 14.2.33.
  - **Correção de follow-up do lint (commit `cb39bd6`):** o `eslint-config-next@14.2`
    exige `@typescript-eslint/eslint-plugin` e `@typescript-eslint/parser` para o
    preset `next/core-web-vitals`; o lint do CI quebrou com `Cannot find module
    '@typescript-eslint/eslint-plugin'`. Resolvido declarando as duas em
    `devDependencies` do `package.json` em `^6.21.0` (linha compatível com ESLint
    8.49 e já travada no lock pelo próprio `eslint-config-next`).
  - **`npm audit` no CI:** novo passo `npm audit --audit-level=high` em
    `.github/workflows/ci.yml`, **não-bloqueante** (`continue-on-error: true`), para
    dar visibilidade contínua a vulnerabilidades de dependências sem travar o
    pipeline. O upgrade do Next já atacou a maior fonte; este passo é a rede de
    segurança contínua.
  - **Reorganização deste registro:** o antigo arquivo único `ANOTACOES.md` foi
    dividido nesta pasta `anotacoes/` (um arquivo por tema + `README.md` de índice),
    conteúdo preservado integralmente.
  - **PENDÊNCIA IMPORTANTE (a confirmar):** o `package-lock.json` foi **editado à
    mão** durante o upgrade (o ambiente de agente não tem acesso ao registro npm). O
    CI usa `npm install` (não `npm ci`), então ele reconcilia o lock a partir do
    `package.json`. **Recomendação:** numa máquina com acesso ao npm, **regenerar e
    commitar o `package-lock.json`** para ele ficar 100% consistente (inclusive com
    as transitivas do `@typescript-eslint` que o CI repopulou). Enquanto isso não for
    feito, o lock não reflete exatamente a árvore resolvida.
  - **Ainda em `develop`:** a promoção para `main` (produção) é manual e só acontece
    após a validação dos testes; até lá, o upgrade não está em produção.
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
- **2026-12-09** — Criado o registro vivo de contexto como arquivo único
  `ANOTACOES.md`, para guardar o estado do site e as hipóteses de trabalho. (Nota:
  em 2026-12-13 esse arquivo único foi reorganizado na pasta `anotacoes/`, com um
  arquivo por tema; o conteúdo foi preservado integralmente.)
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
