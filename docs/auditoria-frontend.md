# Auditoria de Front-end — Apleide

> **Fase 1 (auditoria):** este documento registra o estado atual do front-end comparado ao checklist de 23 categorias. As correções acontecem nas fases seguintes (FEAT-002, FEAT-003), que atualizam este mesmo relatório.

## Contexto

- **Stack:** Next.js 13.5.1 (App Router), React 18, TypeScript, Tailwind CSS + shadcn/Radix UI, Supabase (auth + PostgreSQL).
- **Idioma da interface:** português (pt-BR).
- **Branch:** `issue/auditoria-frontend` (criada a partir de `develop`).
- **Identidade visual:** laranja de marca `#FF6600` (paleta `brand-50..900` em `tailwind.config.ts`) e fonte do logo `Baloo 2` (`--font-logo` em `app/globals.css`). Tipografia de corpo: `Inter` (`app/layout.tsx`).

### Observação sobre identidade visual

A marca é o laranja `#FF6600` e o logotipo em fonte `Baloo 2`. A auditoria **preserva** essa identidade: o trabalho é consolidar tokens e consistência (estados, acessibilidade, metadados), **não** um rebrand. Nenhuma cor de marca, logo ou tom será reinventado.

### Observação sobre métricas (Lighthouse e Core Web Vitals)

**As notas de Lighthouse (performance, acessibilidade, boas práticas, SEO) e os Core Web Vitals (LCP, INP, CLS) NÃO puderam ser medidos neste ambiente.** Motivos:

- O registro npm está bloqueado (respostas HTTP 403), portanto `npm install` não roda e `node_modules` não existe.
- Sem dependências instaladas não é possível executar `next build`, subir um servidor de produção nem rodar um navegador headless/Lighthouse.
- Também não é possível rodar `lint`, `typecheck`, `vitest` ou `build` localmente; o gate autoritativo é o CI (`.github/workflows/ci.yml`).

Por isso **nenhum número de Lighthouse/CWV é inventado neste relatório**. Essas métricas devem ser capturadas no CI ou em um deploy de preview (Vercel) e preenchidas na seção [Métricas antes/depois](#métricas-antesdepois). As recomendações de performance abaixo são baseadas em revisão de código (ex.: `images.unoptimized=true` em `next.config.js`, ausência de `preconnect`, imagens sem `width/height` explícitos).

A legenda de status das tabelas: ✅ existe · ⚠️ parcial · ❌ falta · N/A não se aplica.

---

## 1. Feedback e confirmação visual

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Estados default/hover/focus/active/disabled/loading em interativos | ⚠️ | `components/ui/button.tsx`, `app/cadastro/page.tsx` | Botões shadcn têm hover/focus-visible/disabled; falta estado **loading com spinner** padronizado (cadastro troca só o texto "Criando conta...") | média |
| Botões com spinner durante ações e proteção contra clique duplo | ⚠️ | `app/cadastro/page.tsx`, `app/feedback/page.tsx`, `app/perfil/page.tsx` | Clique duplo é evitado via `disabled={submitting}`, mas não há spinner visual; inconsistente entre telas | média |
| Confirmação de sucesso após ações (toast/check/estado) | ✅ | `components/ui/toaster.tsx`, `hooks/use-toast.ts`, `app/cadastro/page.tsx` (tela de sucesso) | Toaster global + telas de sucesso existem | baixa |
| Mensagens de erro claras, humanas e próximas à ação | ✅ | `app/cadastro/page.tsx` (caixa `bg-red-50`), `app/login/page.tsx` | Mensagens em pt-BR próximas ao formulário | baixa |
| Validação em tempo real com indicação de campo válido/inválido | ⚠️ | `app/cadastro/page.tsx` | Validação só no submit (senha < 6, senhas diferentes); sem feedback inline por campo (`aria-invalid`) enquanto digita | média |
| Confirmação antes de ação destrutiva (modal) + desfazer | ✅ | `app/perfil/page.tsx` (exclusão de conta), `components/ui/alert-dialog.tsx` | Confirmação existe; "desfazer" não se aplica à exclusão de conta | baixa |
| Indicador de progresso em fluxos multi-etapa e uploads | ⚠️ | `app/conteudo/page.tsx`, `components/ui/progress.tsx` | Primitivo `progress` existe mas upload de conteúdo não mostra progresso real | média |

**Nota: 7/10**

## 2. Antecipação e percepção de velocidade

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Skeleton screens em vez de telas em branco | ✅ | `components/ui/skeleton.tsx`, `components/ui/page-skeletons.tsx`, `app/dashboard/loading.tsx`, `app/perfil/loading.tsx` | Skeletons reutilizáveis usados em dashboard/perfil/home | baixa |
| Estados vazios bem desenhados com orientação/CTA | ✅ | `app/dashboard/DashboardClient.tsx` ("Nenhum jogo encontrado") | Empty state presente | baixa |
| Estados de erro de página/rede com "tentar novamente" | ✅ | `app/error.tsx`, `app/global-error.tsx`, `DashboardClient.tsx` (`loadError`) | Error boundary + botão "Tentar novamente"; dashboard trata `loadError` | baixa |
| Atualizações otimistas de UI | N/A | — | Fluxos são formulários com confirmação de servidor (cadastro, feedback, exclusão); otimismo não agrega e esconderia erros de RLS | — |
| Prefetch/lazy loading de rotas, imagens e componentes pesados | ⚠️ | `next/link` (prefetch automático), `hooks/use-image-preload.ts` | Prefetch de rota ok; jogos pesados em `components/games/*` não usam `next/dynamic` | baixa |
| Imagens com dimensões definidas (evitar layout shift) | ⚠️ | `components/site/Navbar.tsx`, `Footer.tsx` | Logo usa `next/image` com import estático (dimensões inferidas); demais imagens de jogo dependem de dados | média |

**Nota: 8/10**

## 3. Animações e micro-interações

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Transições suaves e consistentes (150–300 ms) | ✅ | `tailwind.config.ts` (`fade-in`, `pop-in`), `transition-colors` nos componentes | Durações coerentes | baixa |
| Animação de entrada de modais/dropdowns/menus | ✅ | `components/ui/dialog.tsx`, `dropdown-menu.tsx` (animações Radix `data-[state]`) | Entrada/saída animadas | baixa |
| Transições entre páginas/rotas | ❌ | App Router | Sem transição de rota; navegação é instantânea/seca | baixa |
| Micro-interações em botões/cards/toggles/ícones | ✅ | `DashboardClient.tsx` (`group-hover:scale-110`), `Navbar.tsx` (`active:scale-[0.98]`) | Micro-interações presentes | baixa |
| Respeitar `prefers-reduced-motion` | ✅ | `app/globals.css` | **FEAT-003:** bloco `@media (prefers-reduced-motion: reduce)` neutraliza `animation`/`transition`/`scroll-behavior` globalmente (`*`, `*::before`, `*::after`), cobrindo `float`/`bounce-soft`/`wiggle`/`fade-in`/`pop-in` | baixa |
| Animar apenas `transform`/`opacity` | ✅ | `tailwind.config.ts` (keyframes usam `transform`/`opacity`) | Keyframes de marca já performáticos | baixa |

**Nota: 6/10 → 9/10 (após FEAT-003)** — resta apenas transição entre rotas, item de prioridade baixa.

## 4. Hierarquia visual e layout

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Hierarquia de títulos/subtítulos/corpo/destaque | ✅ | `app/sobre/page.tsx`, `app/contato/page.tsx` (`h1`/`h2`, `text-brand-500`) | Hierarquia clara | baixa |
| Escala de espaçamento consistente (múltiplos de 4/8) | ✅ | Tailwind (escala padrão 4px) | Uso de `gap-*`, `py-*` consistente | baixa |
| Espaço em branco e alinhamento em grid | ✅ | `DashboardClient.tsx` (`max-w-7xl`, grid responsivo) | Layouts centralizados e em grid | baixa |
| Um CTA principal evidente + CTAs secundários distintos | ✅ | `app/cadastro/page.tsx`, `app/not-found.tsx` (primário sólido + `variant="outline"`) | Distinção visual clara | baixa |
| Cards, sombras, bordas e raios padronizados | ✅ | `app/globals.css` (`.card-soft`), `components/ui/card.tsx`, `--radius` | Padrão `card-soft` + raio por token | baixa |

**Nota: 9/10**

## 5. Tipografia

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| No máximo 2 famílias de fonte | ✅ | `app/layout.tsx` (Inter), `--font-logo` (Baloo 2) | Duas famílias: corpo + logo | baixa |
| Escala tipográfica consistente | ✅ | Classes Tailwind `text-sm..5xl` | Escala padrão aplicada | baixa |
| Corpo ≥ 16px e entrelinha confortável (1.4–1.7) | ⚠️ | Vários (`text-sm` = 14px em muitos textos auxiliares) | Corpo base ok (16px), mas há muito `text-sm`/`text-xs` em conteúdo relevante | baixa |
| Comprimento de linha legível (45–75 caracteres) | ✅ | `app/privacidade/page.tsx`, `contato` (`max-w-2xl`/`max-w-4xl`) | Larguras limitadas em texto corrido | baixa |
| Fontes otimizadas (`font-display: swap`, subset) | ⚠️ | `app/layout.tsx` (`Inter({ subsets: ['latin'] })`) | `next/font` já faz subset e `swap`; **Baloo 2 não é carregada via `next/font`** (depende de fallback) | média |

**Nota: 8/10**

## 6. Cores e contraste

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Paleta primária/secundária/neutras/semânticas | ✅ | `app/globals.css` (`--primary`, `--destructive`...), `tailwind.config.ts` (`brand-*`) | Tokens semânticos definidos; sucesso/alerta usam utilitários amber/green direto | baixa |
| Contraste WCAG AA (4.5:1 texto, 3:1 UI) | ⚠️ | `Footer.tsx` (`text-gray-400`), `DashboardClient.tsx` (`text-gray-400`) | Textos cinza-claro sobre branco podem ficar < 4.5:1; validar | média |
| Não depender só de cor para informação | ⚠️ | `app/cadastro/page.tsx` (caixas de erro), `DashboardClient.tsx` (filtro ativo) | Erros têm ícone (bom); filtro ativo usa `aria-pressed` (bom); revisar casos de só-cor | baixa |
| Dark mode, se fizer sentido | ⚠️ | `app/globals.css` (`.dark` definido) | Tokens `.dark` existem mas **não há toggle de tema para o usuário** (`next-themes` está no projeto, não plugado) | baixa |
| Cores como variáveis/tokens, sem valores soltos | ⚠️ | `app/globals.css` (`.bg-brand-grid`, `.card-soft` com `rgba(255,102,0,...)`), `DashboardClient.tsx` (`#FF6600` inline fallback) | Maioria tokenizada; alguns hex/rgba soltos | baixa |

**Nota: 7/10**

## 7. Responsividade

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Layout mobile/tablet/desktop (mobile-first) | ✅ | `DashboardClient.tsx` (`sm:`/`lg:` grid), `Navbar.tsx` (`md:`) | Breakpoints aplicados | baixa |
| Sem scroll horizontal indesejado | ✅ | Containers `max-w-*` + `px-*` | Sem overflow aparente no código | baixa |
| Áreas de toque ≥ 44×44px | ⚠️ | `Navbar.tsx` (botão menu `p-2`), `Footer.tsx` (links de texto) | Alguns alvos (links de rodapé, ícones) abaixo de 44px | média |
| Menu de navegação adaptado para mobile | ✅ | `Navbar.tsx` (`mobileOpen`) | Menu hambúrguer funcional | baixa |
| Imagens/mídia responsivas (`srcset`, `object-fit`) | ⚠️ | `Navbar.tsx`/`Footer.tsx` (`object-contain`), `next.config.js` (`images.unoptimized=true`) | `object-fit` ok; otimização de imagem desativada remove `srcset` automático | média |
| Inputs com tipos corretos (`email`, `tel`, `inputmode`, `autocomplete`) | ⚠️ | `app/cadastro/page.tsx` (`type="email"` ok) | Falta `autocomplete` (`email`, `new-password`, `name`) nos campos | média |

**Nota: 7/10**

## 8. Navegação e usabilidade

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Navegação consistente com indicação da página atual | ✅ | `components/site/Navbar.tsx` | **FEAT-003:** `aria-current="page"` no link ativo (desktop e mobile), somado ao estado visual `bg-brand-50` já existente | baixa |
| Breadcrumbs/voltar em fluxos profundos | ⚠️ | `components/ui/breadcrumb.tsx` (existe), `app/perfil/*` | Primitivo de breadcrumb existe mas não é usado; perfil/subpáginas sem "voltar" explícito | baixa |
| Página 404 personalizada | ✅ | `app/not-found.tsx` | 404 com marca + CTAs | baixa |
| Links e botões com rótulos claros | ✅ | `Navbar.tsx`, `Footer.tsx` | Rótulos claros em pt-BR | baixa |
| Rodapé completo e header consistente | ✅ | `components/site/Footer.tsx`, `Navbar.tsx` | Rodapé com links legais; header fixo | baixa |
| Scroll to top e restauração de scroll ao navegar | ⚠️ | App Router (restauração padrão do Next) | Next restaura scroll, mas não há "voltar ao topo" em páginas longas | baixa |

**Nota: 7/10 → 8/10 (após FEAT-003)** — indicação da página atual agora acessível via `aria-current`.

## 9. Acessibilidade

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| HTML semântico (`header`/`nav`/`main`/`footer`/`button` vs `a`) | ✅ | `Navbar.tsx` (`header`/`nav`), `Footer.tsx` (`footer`), páginas (`main`) | Semântica consistente | baixa |
| Foco visível + ordem lógica de tabulação | ✅ | `components/ui/*` (`focus-visible:ring-2`) | Anel de foco nos primitivos shadcn | baixa |
| Navegação por teclado (focus trap em modais, ESC) | ✅ | `components/ui/dialog.tsx`, `alert-dialog.tsx` (Radix) | Radix já faz focus trap + ESC | baixa |
| `alt` em imagens, `aria-label` em ícones, labels em inputs | ✅ | `Navbar.tsx` (`alt="Apleide"`, `aria-label="Menu"`), `cadastro` (`Label htmlFor`) | Boa cobertura | baixa |
| `aria-live` para toasts e mensagens dinâmicas | ⚠️ | `components/ui/toast.tsx` (Radix toast tem `role`), caixas de erro inline | Toasts Radix anunciam; **caixas de erro inline do formulário não têm `role="alert"`/`aria-live`** | média |
| Um único `h1` por página + hierarquia correta | ✅ | `app/sobre/page.tsx`, `DashboardClient.tsx` | Um `h1` por página | baixa |
| Link "pular para o conteúdo" (skip link) | ✅ | `components/site/Navbar.tsx` + todas as páginas que renderizam `<Navbar/>` | **FEAT-003:** skip link `sr-only focus:not-sr-only` ("Pular para o conteúdo", `href="#conteudo"`) como primeiro focável do `<header>`; alvo `id="conteudo"` presente em **todas** as 20 páginas que renderizam o `Navbar` (no `<main>` onde existe; no contêiner de conteúdo externo em login/cadastro/recuperar-senha/redefinir-senha/perfil/*) | baixa |

**Nota: 6/10 → 8/10 (após FEAT-003)** — skip link e `aria-current` resolvidos; resta `role="alert"`/`aria-live` nas caixas de erro inline dos formulários (prioridade média, fora do escopo desta feature).

## 10. Performance percebida

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Otimização de imagens (formatos modernos, lazy, compressão) | ⚠️ | `next.config.js` (`images.unoptimized: true`) | **Otimização de imagem desativada**; sem WebP/AVIF automático nem `srcset` | média |
| Evitar layout shift (CLS) e bloqueio de renderização | ⚠️ | imagens de jogo sem dimensões fixas | Risco de CLS; medir em CI/preview | média |
| Bundle enxuto com code splitting | ⚠️ | `components/games/*` (sem `next/dynamic`) | App Router faz splitting por rota, mas jogos pesados poderiam ser dinâmicos | baixa |
| Meta tags, favicon e título por página | ✅ | `app/layout.tsx`, `app/icon.png`, `app/manifest.ts`, layouts server por rota | **FEAT-002:** favicon + manifest + `title`/`description` por página (layouts server nas rotas client) — ver categoria 18 | baixa |

**Nota: 5/10 → 7/10 (após FEAT-002)** — metadados/favicon/título resolvidos; itens de imagem/CLS seguem pendentes.

## 11. Polimento e consistência

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Biblioteca de componentes reutilizáveis sem duplicação | ✅ | `components/ui/*` (shadcn completo: button, input, card, dialog, toast, badge...) | Biblioteca ampla e reutilizada | baixa |
| Ícones de um único conjunto com tamanho/peso consistentes | ⚠️ | `lucide-react` em geral; `Navbar.tsx` e `AccessibilityPanel.tsx` usam **SVG inline** manual | Mistura lucide + SVG inline (menu/engrenagem) | baixa |
| Estilo padronizado de formulários/tabelas/listas/badges | ✅ | `components/ui/form.tsx`, `table.tsx`, `badge.tsx` | Primitivos padronizados | baixa |
| Seleção de texto, scrollbar e `:focus-visible` customizados | ✅ | `app/globals.css` | **FEAT-003:** `:focus-visible` global com o anel de marca (`hsl(var(--ring))`), `::selection` com tom da marca e scrollbar customizada (Webkit `::-webkit-scrollbar-*` + Firefox `scrollbar-width`/`scrollbar-color`), além do `.scrollbar-hide` já existente | baixa |
| Tratamento de textos longos (truncate) e dados ausentes | ⚠️ | `Navbar.tsx` (`split(' ')[0]`), `DashboardClient.tsx` (fallbacks `?? 'Aluno'`) | Fallbacks presentes; falta `truncate`/`line-clamp` em títulos de card longos | baixa |

**Nota: 8/10 → 9/10 (após FEAT-003)** — seleção/scrollbar/`:focus-visible` de marca resolvidos; resta `truncate`/`line-clamp` em títulos longos.

## 12. Microcopy e conteúdo

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Textos de botão orientados à ação | ✅ | `app/cadastro/page.tsx` ("Criar Conta Grátis"), `error.tsx` ("Tentar novamente") | Verbos de ação | baixa |
| Mensagens de erro/sucesso/vazio com tom humano e consistente | ✅ | `DashboardClient.tsx`, `cadastro`, `not-found.tsx` | Tom acolhedor em pt-BR | baixa |
| Placeholders que ajudam sem substituir o label | ✅ | `cadastro` (`placeholder="seu@email.com"` + `Label`) | Label + placeholder coexistem | baixa |
| Helper text em campos complexos | ✅ | `cadastro` (lista de requisitos de senha) | Ajuda contextual presente | baixa |
| Títulos e descrições claros, sem jargão | ✅ | `app/sobre/page.tsx` | Linguagem simples | baixa |
| Idioma e tom consistentes | ✅ | Todo o app (pt-BR) | Consistente | baixa |

**Nota: 9/10**

## 13. Formulários avançados

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Máscaras/formatação (telefone, CPF, CEP, cartão, datas) | N/A | `app/cadastro/page.tsx`, `feedback` | Formulários só têm nome/e-mail/senha/texto; não há CPF/telefone/CEP/cartão | — |
| Mostrar/ocultar senha + indicador de força | ⚠️ | `app/cadastro/page.tsx` (olho de mostrar/ocultar ✅) | Mostrar/ocultar ok; **sem medidor de força de senha** | baixa |
| Autopreenchimento de endereço por CEP | N/A | — | Não há campo de endereço | — |
| Campos obrigatórios/opcionais indicados | ⚠️ | `cadastro` (`required` no HTML) | `required` presente, mas sem marcação visual (`*`) explícita | baixa |
| Foco automático no primeiro campo com erro | ❌ | `app/cadastro/page.tsx` | Após submit inválido não há `focus()` no campo com erro | baixa |
| Preservação dos dados digitados em caso de erro | ✅ | `cadastro`, `feedback` (estado React mantém valores) | Valores preservados | baixa |
| Salvamento automático de rascunho em forms longos | N/A | — | Não há formulários longos o suficiente para justificar autosave | — |
| Enter para enviar, Tab na ordem, `autocomplete` correto | ⚠️ | `cadastro` (`<form onSubmit>` dá Enter ✅) | Enter ok; falta `autocomplete` nos inputs | média |

**Nota: 6/10**

## 14. Busca, filtros e listagens

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Busca com sugestões, estado vazio e limpar busca | ⚠️ | `app/dashboard/DashboardClient.tsx` | Busca + contagem + empty state ok; **sem botão "limpar"** nem sugestões/autocomplete | baixa |
| Filtros/ordenação com indicação clara do ativo | ✅ | `DashboardClient.tsx` (chips de categoria com `aria-pressed`) | Filtro ativo evidente | baixa |
| Paginação ou scroll infinito com indicador | N/A | `components/ui/pagination.tsx` (existe) | Catálogo de jogos é pequeno; sem necessidade de paginação | — |
| Contagem de resultados + "nenhum resultado" com sugestões | ✅ | `DashboardClient.tsx` ("X jogos encontrados", "Nenhum jogo encontrado") | Presente | baixa |
| Tabelas responsivas com cabeçalho fixo e ordenação | N/A | `components/admin/FeedbackPanel.tsx` (listas simples, não tabelas de dados) | Admin usa listas/cards simples, não tabelas de grande volume | — |

**Nota: 8/10**

## 15. Confiança e conversão

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| CTA principal acima da dobra e repetido | ✅ | `app/page.tsx` (home), `cadastro` | CTA "Criar conta" presente | baixa |
| Prova social (depoimentos, avaliações, logos, números) | ❌ | `app/page.tsx` | Sem depoimentos/prova social (plataforma educacional institucional) | baixa |
| Selos de segurança/garantias/políticas perto da decisão | ⚠️ | `app/cadastro/page.tsx` (lista "Grátis/Acesso a todos os jogos") | Benefícios listados; sem link direto a privacidade/termos junto ao botão de cadastro | baixa |
| Contato fácil (WhatsApp, e-mail, endereço) | ✅ | `app/contato/page.tsx`, `Footer.tsx` | E-mail de contato visível | baixa |
| Redução de atrito (menos campos/cliques) | ✅ | `cadastro` (nome/e-mail/senha + tipo) | Cadastro enxuto | baixa |
| FAQ e links de ajuda em pontos de dúvida | ⚠️ | `app/sobre/page.tsx` | Sem FAQ dedicado | baixa |
| Preço/prazo/custos claros antes da conclusão | N/A | README/AGENTS.md | **Plataforma gratuita, sem e-commerce/checkout**; não há preço, prazo ou custo | — |

**Nota: 7/10** (categoria em grande parte N/A por ser plataforma educacional gratuita)

## 16. Onboarding e orientação

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Primeira experiência guiada (tour/dicas/checklist) | ❌ | — | Sem tour ou checklist de primeiro uso | baixa |
| Tooltips/popovers em elementos não óbvios | ⚠️ | `components/ui/tooltip.tsx`, `popover.tsx` (existem) | Primitivos existem mas quase não são usados na app | baixa |
| Indicação de novidades e itens não lidos (badges) | ⚠️ | `app/novidades/page.tsx` (página existe), `components/ui/badge.tsx` | Página de novidades existe; sem badge de "não lido" | baixa |
| Estado de "primeiro uso" diferente de "sem dados" | ⚠️ | `DashboardClient.tsx` | Empty state único (não distingue primeiro acesso de busca vazia) | baixa |

**Nota: 4/10**

## 17. Notificações e comunicação com o usuário

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Sistema único de toasts/alertas/banners por gravidade | ⚠️ | `components/ui/toaster.tsx` + `sonner.tsx` (dois sistemas), `alert.tsx` | **Dois sistemas de toast** (shadcn toaster e sonner); consolidar | baixa |
| Banner global (manutenção/offline/erro de conexão) | ❌ | — | Não existe banner global | baixa |
| Detecção de offline com aviso e reenvio | ❌ | — | Sem detecção de `navigator.onLine` | baixa |
| Aviso de sessão expirando com opção de continuar | ❌ | `lib/auth-context.tsx` | Sem aviso de expiração de sessão | baixa |
| Confirmação visual de cópia/salvamento/envio | ⚠️ | toasts em `feedback`/`perfil` | Salvamento/envio ok; sem "copiar" com confirmação | baixa |

**Nota: 4/10**

## 18. SEO e compartilhamento

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| `title` e `meta description` únicos por página | ✅ | `app/contato/page.tsx`, `cookies`, `novidades`, `privacidade`, `termos`; **FEAT-002:** layouts server para `login`, `cadastro`, `dashboard`, `recuperar-senha`, `redefinir-senha`, `feedback`, `conteudo`; `app/layout.tsx` com `title.template '%s — Apleide'` | Páginas client passam a ter `title`/`description` via `layout.tsx` server irmão; demais já exportavam `metadata` | baixa |
| Open Graph e Twitter Cards com imagem | ✅ | `app/layout.tsx`, `public/og-image.png` | **FEAT-002:** removido o placeholder `bolt.new`; `metadataBase` + OG `locale pt_BR`/`type website`/`siteName`; imagem local `/og-image.png` (ver caveat de asset abaixo) | baixa |
| Favicon multi-tamanho e `apple-touch-icon` | ✅ | `app/icon.png`, `app/apple-icon.png`, `app/manifest.ts` | **FEAT-002:** favicon via convenção App Router (`app/icon.png`) + `apple-icon.png` + `manifest.webmanifest` | baixa |
| `sitemap.xml`, `robots.txt`, URLs amigáveis, canonical | ✅ | `app/sitemap.ts`, `app/robots.ts`, `app/layout.tsx` (`alternates.canonical`) | **FEAT-002:** `sitemap.xml` com rotas públicas, `robots.txt` bloqueando `/api/`, `/admin/`, `/perfil`, canonical no root | baixa |
| Dados estruturados (schema.org) | ⚠️ | — | Sem JSON-LD (`Organization`/`WebSite`) | baixa |
| `lang` correto no `<html>` | ✅ | `app/layout.tsx` (`lang="pt-BR"`) | Correto | baixa |
| Headings e conteúdo semântico para indexação | ✅ | páginas institucionais | Boa estrutura | baixa |

**Nota: 4/10 → 9/10 (após FEAT-002)** — resta apenas JSON-LD (`Organization`/`WebSite`), item de prioridade baixa.

## 19. Privacidade, legal e segurança visível

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Banner de cookies/consentimento LGPD com opção de recusar | ✅ | `components/site/CookieConsent.tsx`, `app/layout.tsx` | **FEAT-003:** banner fixo (pt-BR) com "Aceitar" e "Recusar", persistência em `localStorage` (`apleide-cookie-consent`), links para `/cookies` e `/privacidade`, `role="region"` + `aria-live="polite"`. Nota honesta: o app usa só cookies essenciais, então "Recusar" apenas registra a preferência e não desativa funcionalidade | baixa |
| Links para Privacidade e Termos no rodapé e formulários | ⚠️ | `components/site/Footer.tsx` (rodapé ✅) | Rodapé ok; **formulários de cadastro não linkam** termos/privacidade | média |
| HTTPS e ausência de conteúdo misto | ✅ | `app/layout.tsx` (OG/Twitter apontam para `/og-image.png` local) | **FEAT-002:** removido o placeholder externo `bolt.new`; OG/Twitter usam asset local (mesma origem), sem conteúdo misto; deploy Vercel serve via HTTPS | baixa |
| Nenhum dado sensível exposto no front | ⚠️ | `app/error.tsx` (`console.error`), chaves via `NEXT_PUBLIC_*` | Anon key do Supabase é pública por design; revisar `console.*` em produção | baixa |
| Links externos com `rel="noopener noreferrer"` | ⚠️ | `app/contato/page.tsx` (`<a href="/privacidade">` interno), poucos externos | Poucos links externos; garantir `rel` onde houver `target="_blank"` | baixa |

**Nota: 5/10 → 7/10 (após FEAT-003)** — banner de consentimento LGPD implementado; resta linkar termos/privacidade junto aos formulários (prioridade média, fora do escopo desta feature).

## 20. Performance mensurável (Core Web Vitals)

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Medir LCP/INP/CLS e corrigir fora do ideal | ❌ | — | **Não mensurável neste ambiente** (ver "Observação sobre métricas"); medir em CI/preview | **alta** |
| Rodar Lighthouse e registrar antes/depois | ❌ | — | Não executável sem build/navegador aqui; registrar em CI/preview | **alta** |
| Preload de recursos críticos, `preconnect` externos | ⚠️ | `app/layout.tsx` | `next/font` já otimiza Inter; **sem `preconnect`** explícito p/ domínios externos | média |
| Remover CSS/JS não usado, avaliar terceiros | ⚠️ | `tailwind.config.ts` (purge por content ✅) | Tailwind purga CSS; avaliar primitivos shadcn não usados | baixa |
| Cache e compressão de assets estáticos | ✅ | Vercel/Next (padrão) | Gerenciado pela plataforma | baixa |
| Fontes e imagens acima da dobra priorizadas | ⚠️ | `Navbar.tsx`/`Footer.tsx` (`priority` no logo) | Logo com `priority` ✅; `images.unoptimized=true` limita otimização | média |

**Nota: 4/10** (limitado pela impossibilidade de medir aqui)

## 21. Resiliência e compatibilidade

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Error boundaries e fallback para erros inesperados | ✅ | `app/error.tsx`, `app/global-error.tsx` | Boundaries presentes | baixa |
| Comportamento com JS lento/falhando em partes | ⚠️ | `cadastro` (notificação best-effort com try/catch) | Degrada bem em alguns fluxos; cobertura parcial | baixa |
| Compatibilidade com navegadores principais e iOS/Android | ⚠️ | CSS Tailwind padrão | Sem testes cross-browser executáveis aqui | baixa |
| Viewport mobile (`100dvh`, safe areas, teclado virtual) | ✅ | `app/globals.css` | **FEAT-003:** utilitários `.min-h-dvh` (com fallback `100vh`) e `.safe-area-padding` (`env(safe-area-inset-*)`); o banner de cookies já usa `safe-area-padding`. Aditivos — não restilizam layouts existentes | baixa |
| Estilos de impressão (`@media print`) | ✅ | `app/globals.css`, `components/site/Navbar.tsx`, `components/site/Footer.tsx` | **FEAT-003:** `@media print` com utilitário `.no-print` (aplicado em Navbar/Footer/banner) e reset preto-sobre-branco para texto e links | baixa |
| Zoom 200% e fontes maiores do sistema | ⚠️ | layout responsivo | Provável ok via `rem`; validar | baixa |
| `prefers-color-scheme` e `prefers-contrast` | ⚠️ | `.dark`/`.high-contrast` são por classe | Tokens existem mas **não reagem a `prefers-color-scheme`/`prefers-contrast`** do SO (fora do escopo desta feature; ver Sugestões futuras) | baixa |

**Nota: 5/10 → 7/10 (após FEAT-003)** — `100dvh`/safe-areas e `@media print` resolvidos; resta reagir a `prefers-color-scheme`/`prefers-contrast` do SO (prioridade baixa).

## 22. Organização e manutenção do código de UI

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Design tokens centralizados (cores, espaçamento, tipo, sombras, z-index) | ✅ | `app/globals.css` (`:root`/`.dark`/`.high-contrast`), `tailwind.config.ts` | Tokens centralizados; z-index ainda ad-hoc (`z-40`/`z-50`) | baixa |
| Sem estilos inline/`!important`/valores mágicos | ⚠️ | `DashboardClient.tsx` (`style={{ backgroundColor: game.subject?.color ?? '#FF6600' }}`) | Inline justificado (cor vinda de dados), mas há hex de fallback solto | baixa |
| Nomenclatura/estrutura de componentes consistentes | ✅ | `components/ui`, `components/site`, `components/GameUI` | Organização por domínio clara | baixa |
| Remoção de CSS/componentes/assets mortos | ⚠️ | `components/ui/*` (muitos primitivos shadcn possivelmente não usados: `carousel`, `menubar`, `resizable`...) | Vários primitivos podem estar sem uso | baixa |
| Documentação dos componentes (Storybook/style guide) | ❌ | — | Sem Storybook nem página de style guide | baixa |

**Nota: 7/10**

## 23. Verificação final

| Item | Status | Onde (arquivo/componente) | Problema | Prioridade |
|---|---|---|---|---|
| Executar lint, build e testes existentes | ⚠️ | `.github/workflows/ci.yml` | **Não executável neste ambiente** (registry 403, sem `node_modules`); CI é o gate | **alta** |
| Testar manualmente fluxos em mobile e desktop | ❌ | — | Sem navegador neste ambiente; validar em preview | média |
| Auditoria automatizada de acessibilidade (axe/Lighthouse) | ❌ | — | Não executável aqui; rodar em CI/preview | média |
| Notas antes/depois no relatório | ⚠️ | este documento | Placeholder preparado; números a preencher via CI/preview | alta |

**Nota: N/A neste ambiente** (verificação depende do CI/preview)

---

## Resumo de notas por categoria

| # | Categoria | Nota (antes) |
|---|---|---|
| 1 | Feedback e confirmação visual | 7/10 |
| 2 | Antecipação e percepção de velocidade | 8/10 |
| 3 | Animações e micro-interações | 6/10 → 9/10 (FEAT-003) |
| 4 | Hierarquia visual e layout | 9/10 |
| 5 | Tipografia | 8/10 |
| 6 | Cores e contraste | 7/10 |
| 7 | Responsividade | 7/10 |
| 8 | Navegação e usabilidade | 7/10 → 8/10 (FEAT-003) |
| 9 | Acessibilidade | 6/10 → 8/10 (FEAT-003) |
| 10 | Performance percebida | 5/10 → 7/10 (FEAT-002) |
| 11 | Polimento e consistência | 8/10 → 9/10 (FEAT-003) |
| 12 | Microcopy e conteúdo | 9/10 |
| 13 | Formulários avançados | 6/10 |
| 14 | Busca, filtros e listagens | 8/10 |
| 15 | Confiança e conversão | 7/10 |
| 16 | Onboarding e orientação | 4/10 |
| 17 | Notificações e comunicação | 4/10 |
| 18 | SEO e compartilhamento | 4/10 |
| 19 | Privacidade, legal e segurança | 5/10 → 7/10 (FEAT-003) |
| 20 | Performance mensurável (CWV) | 4/10 |
| 21 | Resiliência e compatibilidade | 5/10 → 7/10 (FEAT-003) |
| 22 | Organização/manutenção de UI | 7/10 |
| 23 | Verificação final | N/A |

---

## Lista priorizada de implementação

### Prioridade ALTA

1. **SEO base e metadados (categoria 18, 10):** `metadataBase` + template de título em `app/layout.tsx`; substituir imagem OG placeholder `bolt.new` por asset próprio; favicon/`icon`/`apple-icon`/`manifest`; `app/sitemap.ts` + `app/robots.ts`; `title`/`description` por página (via objeto `metadata` em páginas server e `export const metadata` onde possível, ou wrappers para páginas client). → **FEAT-002**
2. **`prefers-reduced-motion` (categoria 3):** bloco global em `app/globals.css` neutralizando animações para quem pede menos movimento. → **FEAT-003**
3. **Skip-to-content + `aria-current` (categoria 9, 8):** link "pular para o conteúdo" no `Navbar`/layout com `<main id="conteudo">`; `aria-current="page"` no link ativo. → **FEAT-003**
4. **Banner de consentimento de cookies LGPD (categoria 19):** banner com opção de aceitar/recusar, persistência de escolha, link para `/cookies`. → **FEAT-003**

### Prioridade MÉDIA

5. Estado de loading com spinner padronizado em botões + proteção contra clique duplo consistente (cat. 1).
6. `aria-live`/`role="alert"` nas caixas de erro inline dos formulários (cat. 9).
7. `autocomplete` correto nos inputs de cadastro/login (cat. 7, 13).
8. `@media print` para páginas de termos/privacidade (cat. 21).
9. Revisar contraste de textos `text-gray-400` (cat. 6).
10. `::selection` de marca + `:focus-visible` global; `100dvh`/safe-areas em telas full-height (cat. 11, 21).
11. Carregar `Baloo 2` via `next/font` com `display: swap` (cat. 5).

### Prioridade BAIXA

12. Consolidar sistema de toasts (toaster vs sonner) — cat. 17.
13. Medidor de força de senha + foco automático no primeiro erro — cat. 13.
14. Botão "limpar busca" no dashboard — cat. 14.
15. Toggle de tema (dark mode) usando `next-themes` já presente — cat. 6.
16. JSON-LD (`Organization`/`WebSite`) — cat. 18.

---

## Arquivos criados/alterados

> Preenchido conforme a implementação avança.

- **FEAT-001 (esta fase):** criado `docs/auditoria-frontend.md`.
- **FEAT-002 (SEO/metadados):**
  - Alterado `app/layout.tsx`: `metadataBase`, `title` em template (`{ default, template: '%s — Apleide' }`), `alternates.canonical`, OG `locale pt_BR`/`type website`/`siteName`, imagem OG/Twitter local `/og-image.png` (removido o placeholder `bolt.new`).
  - Criado `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts` (tipos `MetadataRoute` nativos do Next 13).
  - Criado `app/icon.png`, `app/apple-icon.png` (favicon/apple-touch-icon via convenção App Router) e `public/og-image.png`. **Caveat:** os três PNGs são cópias do logo `components/site/logo.png` (2000×2000, quadrado). Substituir por um `apple-icon.png` 180×180 e uma arte OG dedicada 1200×630 antes de produção; o `next/og`/`ImageResponse` não pôde ser validado neste ambiente (sem `node_modules`).
  - Criados layouts Server Component com `metadata` pt-BR: `app/login/layout.tsx`, `app/cadastro/layout.tsx`, `app/dashboard/layout.tsx`, `app/recuperar-senha/layout.tsx`, `app/redefinir-senha/layout.tsx`, `app/feedback/layout.tsx`, `app/conteudo/layout.tsx` (apenas wrap de `{children}`, sem alterar a lógica client).
  - Criados testes: `app/sitemap.test.ts`, `app/robots.test.ts`, `app/manifest.test.ts`.
- **FEAT-003 (acessibilidade/movimento/resiliência/consentimento de cookies):**
  - Alterado `app/globals.css`: bloco `@media (prefers-reduced-motion: reduce)` (cat. 3); `:focus-visible` com anel de marca, `::selection` de marca e scrollbar customizada Webkit + Firefox (cat. 9/11); `@media print` com reset preto-sobre-branco e classe `.no-print` (cat. 21); utilitários `.min-h-dvh` (fallback `100vh` + `100dvh`) e `.safe-area-padding` (`env(safe-area-inset-*)`) (cat. 21).
  - Alterado `components/site/Navbar.tsx`: skip link `sr-only focus:not-sr-only` ("Pular para o conteúdo" → `#conteudo`) como primeiro focável do `<header>`; `aria-current="page"` nos links ativos (desktop e mobile); classe `.no-print` no `<header>`.
  - Alterado `components/site/Footer.tsx`: classe `.no-print` no `<footer>`.
  - Alterado `app/page.tsx`, `app/dashboard/DashboardClient.tsx`, `app/not-found.tsx`: adicionado o alvo `id="conteudo"` ao contêiner de conteúdo principal (home: contêiner interno do hero; dashboard/404: `<main>`). Sem reestruturação de layout.
  - Criado `components/site/CookieConsent.tsx`: banner LGPD client component (pt-BR) com "Aceitar"/"Recusar", persistência em `localStorage`, links para `/cookies` e `/privacidade`, `role="region"` + `aria-live="polite"`, guarda de SSR (acesso ao `localStorage` só em `useEffect`). Montado uma vez em `app/layout.tsx` após `{children}`, ao lado do `<Toaster/>`. Não há gating de funcionalidade por consentimento.
  - Alterado `app/layout.tsx`: import e montagem de `<CookieConsent/>`.
  - Criado `components/site/CookieConsent.test.tsx`: testa exibição com `localStorage` vazio, ocultação + persistência ao aceitar/recusar, links das políticas e ausência do banner quando já há preferência salva.

## Métricas antes/depois

> **Não capturadas neste ambiente** (sem registry npm, sem `node_modules`, sem build/navegador). Devem ser medidas no CI ou em deploy de preview (Vercel) com Lighthouse.

| Métrica | Antes | Depois | Meta |
|---|---|---|---|
| Lighthouse — Performance | _(medir no CI/preview)_ | _a preencher_ | ≥ 90 |
| Lighthouse — Acessibilidade | _(medir no CI/preview)_ | _a preencher_ | ≥ 90 |
| Lighthouse — Boas práticas | _(medir no CI/preview)_ | _a preencher_ | ≥ 90 |
| Lighthouse — SEO | _(medir no CI/preview)_ | _a preencher_ | ≥ 90 |
| LCP | _(medir no CI/preview)_ | _a preencher_ | < 2,5 s |
| INP | _(medir no CI/preview)_ | _a preencher_ | < 200 ms |
| CLS | _(medir no CI/preview)_ | _a preencher_ | < 0,1 |

## Não foi possível fazer e por quê

- **Lighthouse e Core Web Vitals:** ambiente sem acesso ao registry npm (HTTP 403) e sem `node_modules`; impossível buildar ou rodar navegador headless. Medir no CI/preview.
- **`lint`/`typecheck`/`vitest`/`build` locais:** mesma restrição; o CI (`.github/workflows/ci.yml`) é o gate autoritativo.
- **Arte dedicada de OG/ícones (FEAT-002):** sem `node_modules` não foi possível validar a geração dinâmica via `next/og`/`ImageResponse`, e não se fabricam bytes de imagem. `app/icon.png`, `app/apple-icon.png` e `public/og-image.png` são cópias do logo (2000×2000 quadrado); substituir por `apple-icon.png` 180×180 e arte OG 1200×630 dedicadas antes de produção.
- **Auditoria de acessibilidade automatizada (axe/Lighthouse) para validar as mudanças da FEAT-003:** mesma restrição de ambiente (sem build/navegador). O skip link, `aria-current`, `:focus-visible`, `prefers-reduced-motion` e o comportamento de impressão devem ser verificados visualmente e com leitor de tela no preview da Vercel.
- **`prefers-color-scheme`/`prefers-contrast` reagindo ao SO (cat. 21):** fora do escopo desta feature. Os tokens `.dark`/`.high-contrast` existem mas continuam acionados por classe; conectar ao SO exige decisão de produto (toggle de tema) — listado em Sugestões futuras.
- **Links de termos/privacidade junto aos formulários (cat. 19):** o banner LGPD foi entregue; adicionar os links ao lado do botão de cadastro/feedback ficou fora do escopo desta feature (prioridade média).

## Sugestões futuras fora do escopo

> _A preencher ao fim da implementação._

- Toggle de tema claro/escuro para o usuário, ligado aos tokens `.dark` já existentes (`next-themes` já está no projeto), e opcionalmente reagindo a `prefers-color-scheme`/`prefers-contrast` do SO (fecharia os itens restantes da cat. 21).
- Dados estruturados schema.org (JSON-LD `Organization`/`WebSite`/`EducationalOrganization`) para melhor indexação e rich results (cat. 18).
- Página de style guide / Storybook documentando os primitivos `components/ui` e os tokens de marca.
- Consolidar os dois sistemas de toast (`toaster` shadcn + `sonner`) em um só.
- Reavaliar `images.unoptimized=true` em `next.config.js` para habilitar otimização de imagem (WebP/AVIF, `srcset`).
- Detecção de offline e aviso de sessão expirando.
