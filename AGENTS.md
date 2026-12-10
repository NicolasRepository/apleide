# AGENTS.md

Guia para agentes e colaboradores que trabalham neste repositório.

## 1. Escopo e descrição do projeto

Apleide é uma plataforma educacional de jogos para alfabetização e ensino fundamental.
A proposta é tornar o aprendizado divertido, com jogos pensados para professores e alunos
e acessibilidade para lousas interativas.

**Stack:**

- **Next.js 13.5.1** (App Router) + **TypeScript** + **React 18**
- **Supabase** como backend (autenticação e banco de dados PostgreSQL)
- **Tailwind CSS** + **Radix UI / shadcn** na interface
- Deploy via **Vercel** (Next.js detectado automaticamente; sem arquivo de configuração de deploy)

**Estrutura de pastas:**

- `app/` — rotas do App Router (admin, api, cadastro, conteudo, dashboard, jogar/[slug], login, perfil, sobre, `layout.tsx`, `page.tsx`, `globals.css`)
- `components/GameUI/` — chrome dos jogos; `GameShell` orquestra pontuação e conclusão
- `components/games/` — implementações concretas dos jogos (TextoLacunado, TextoFatiado, FatiadoELacunado, Lotoleitura)
- `components/site/` — Navbar, Footer e logo
- `components/ui/` — primitivos shadcn
- `lib/` — contexto de autenticação, utilitários, tipos e integração Supabase (`lib/supabase/`)
- `hooks/` — hooks React (ex.: `use-games.ts`)
- `supabase/` — schema e migrações do banco
- `audios/` — assets de áudio de origem (feedback); os arquivos servidos ao navegador em tempo de execução ficam em `public/sounds/`
- `public/` — arquivos estáticos servidos pelo Next.js; `public/sounds/` contém os mp3s de feedback referenciados por `lib/audio.ts` como `/sounds/*.mp3`

A interface é escrita em português. Novos textos voltados ao usuário devem seguir o mesmo idioma.

## 2. Fluxo de branches

O projeto usa três tipos de branch:

- **`main`** — produção. É o ambiente estável, publicado.
- **`develop`** — testes. Integra as entregas antes de irem para produção.
- **`issue/<nome>`** — uma branch por lote de trabalho (uma por "batch").

Regras de ordem e integração:

- A ordem de promoção é sempre: `issue/*` → `develop` → `main`.
- Toda branch `issue/*` é criada **a partir de `develop`**.
- **Não há commits diretos em `main` nem em `develop`.** Todo trabalho acontece em `issue/*`.
- Ao concluir um lote, faça o merge da `issue/*` em `develop`.
- O merge de `develop` em `main` só acontece **após a validação dos testes** e está fora do escopo
  do trabalho automatizado (é feito manualmente).

## 3. Convenção de identidade dos commits

Todos os commits devem usar a seguinte identidade:

- `user.name = NicolasRepository`
- `user.email = nicolasalmeidafaria@gmail.com`

**NÃO assuma que essa identidade já está configurada.** SEMPRE CONFERIR SE ESTÁ
CONFIGURADO antes de commitar: verifique com `git config user.name` e
`git config user.email` e compare com os valores acima. Se qualquer um divergir,
configure-o localmente no repositório antes do commit:

```bash
git config user.name "NicolasRepository"
git config user.email "nicolasalmeidafaria@gmail.com"
```

Confirme também que tanto o autor quanto o committer dos commits usam essa identidade.
Mantenha commits pequenos, atômicos e com mensagens claras.

## 4. Manual / Fora de escopo

- **Confirmação de e-mail via Brevo:** a confirmação de e-mail via Brevo já está
  configurada em produção (SMTP no painel do Supabase); credenciais/templates ficam
  fora do código versionado.
- **Sem comentários HTML nos templates de e-mail:** NÃO use comentários HTML
  (`<!-- ... -->`) dentro dos templates enviáveis em `emails/*.html`. O editor de
  templates de e-mail do Supabase falha de forma SILENCIOSA ao salvar quando há
  comentários: ele mantém o conteúdo antigo sem apresentar erro, então o e-mail
  desatualizado continua sendo enviado. Qualquer documentação ou anotação sobre os
  templates deve ficar em `emails/README.md` (markdown), nunca como comentário no HTML.
  O `<!DOCTYPE html>` é uma declaração de doctype, não um comentário, e deve ser mantido.

## 5. Execução de testes e build

Os testes (`vitest`), o `typecheck`, o `lint` e o `build` são executados automaticamente
pelo workflow de CI em `.github/workflows/ci.yml` a cada push/PR — essa é a validação
autoritativa. Em ambientes de agente sem acesso ao registro npm (onde `npm install` falha
e não há `node_modules`), não tente rodar `npm test`/`npm run build`/`typecheck`/`lint`
localmente: eles vão falhar por falta de dependências, não por erro do código. Nesses
casos, valide por revisão de código e testes corretos por construção, faça o push e confie
no CI como gate. Quando o ambiente tiver dependências instaláveis, rode os testes
normalmente antes de publicar.

## 6. Conflito entre AGENTS.md e o prompt

Quando houver conflito entre as regras deste guia e a instrução do prompt do usuário,
a **prioridade é do prompt**: a instrução explícita do usuário prevalece sobre o que
está escrito aqui. As regras das seções 1 a 5 continuam valendo como padrão; esta seção
só trata do que fazer quando o prompt as sobrepõe explicitamente.

Antes de aplicar a sobreposição, o agente deve **confirmar com o usuário**: perguntar se
ele tem certeza e **mostrar o conflito específico** (qual regra do guia está sendo
contrariada). Essa confirmação **não deve parar o fluxo de trabalho** do agente: o
conflito é apresentado como uma decisão de permitir ou não (o botão de "permitir ou não"),
e o fluxo segue normalmente assim que a permissão é concedida. Ou seja, não bloqueie nem
interrompa o trabalho; apenas exiba o conflito para uma decisão rápida de permitir/negar e
prossiga após a aprovação.

## 7. Registro vivo de contexto (pasta anotacoes/)

A pasta [`anotacoes/`](./anotacoes/) é o **registro vivo** onde IAs e
colaboradores anotam o **estado atual do site**, hipóteses de trabalho, problemas
conhecidos e tudo que for relevante para o contexto futuro. Ela está organizada por
tema (estado da stack/deploy, problemas conhecidos, dívidas técnicas e histórico de
decisões), com um índice em [`anotacoes/README.md`](./anotacoes/README.md).

**Anotar NÃO é opcional — é obrigatório.** Todo agente ou colaborador **DEVE**:

1. **Consultar** a pasta `anotacoes/` antes de começar qualquer trabalho.
2. **Registrar** uma **nota datada no topo da lista em
   `anotacoes/historico-decisoes.md`** ao final de todo lote de trabalho (ou sempre
   que descobrir, mudar ou corrigir algo relevante). Não concluir um trabalho sem
   deixar essa nota: o que foi feito, as decisões tomadas e seu racional, e
   pendências / pontos a confirmar.
3. Manter os demais arquivos temáticos (`stack-e-deploy.md`,
   `problemas-conhecidos.md`, `dividas-tecnicas.md`) atualizados quando o estado que
   eles descrevem mudar.

**Atenção:** o conteúdo da pasta `anotacoes/` é **contexto**, não **verdade absoluta**.
São observações e hipóteses que podem estar desatualizadas ou incorretas. **Sempre
verifique** (código, painéis da Vercel e do Supabase, logs) antes de depender de
qualquer informação registrada lá. Diferentemente deste guia (que define regras),
`anotacoes/` é apenas memória de contexto.

## 8. Mecanismos de reforço destas regras

Dois mecanismos versionados ajudam a fazer este guia ser seguido:

- **Steering sempre-ativo do Kiro** em [`.kiro/steering/projeto.md`](./.kiro/steering/projeto.md)
  (front-matter `inclusion: always`): reforça que o agente deve ler este
  `AGENTS.md` **a partir da `develop` atualizada** (`git checkout develop && git pull`)
  no início de cada tarefa, pois as regras autoritativas estão na `develop` — que
  pode conter alterações ainda não promovidas para a `main`.
- **Git hook versionado** em [`.githooks/commit-msg`](./.githooks/commit-msg): trava
  mecânica que rejeita o commit se a identidade do autor não for exatamente
  `NicolasRepository <nicolasalmeidafaria@gmail.com>` (seção 3). Ative uma vez por
  clone com `git config core.hooksPath .githooks` (ver [`.githooks/README.md`](./.githooks/README.md)).
