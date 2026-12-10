# Dívidas técnicas e pontos de atenção (notas, não ordens)

- **Regenerar o `package-lock.json` num ambiente com acesso ao npm.** Durante o
  upgrade do Next (lote `issue/next-upgrade-audit-anotacoes`, PR #66, 2026-12-13) o
  lock foi **editado à mão**, porque o ambiente de agente **não tem acesso ao
  registro npm** (`npm install` dá `403 Forbidden`). Logo, o lock versionado **não
  reflete a árvore completa e verificada**: faltam entradas transitivas e os hashes
  `resolved`/`integrity` que só o `npm install` de verdade calcula. Não quebra nada
  hoje porque o **CI usa `npm install`** (não `npm ci`), e o `npm install` completa o
  lock a partir do `package.json` — mas essa correção acontece só na máquina efêmera
  do CI e não volta ao repositório. **Ação:** em qualquer máquina com acesso ao npm
  (não precisa ser uma específica), rodar `npm install`, depois `git add
  package-lock.json` e commitar o lock regenerado. Enquanto isso não for feito, ficamos
  presos ao `npm install` no CI e o lock não é uma fotografia fiel da árvore.
- Há **vulnerabilidades reportadas pelo `npm audit`** — revisar. (Desde o PR #66, o CI
  roda `npm audit --audit-level=high` de forma **não-bloqueante** (`continue-on-error`);
  usar a saída desse passo como ponto de partida da revisão.)
- O **CI usa `npm install` (não `npm ci`)**. Só dá para migrar para `npm ci` **depois**
  de regenerar e commitar o `package-lock.json` completo (ver primeiro item): o `npm ci`
  recusa rodar com um lock inconsistente.
- **Alinhar a versão do Node** entre CI (22) e produção (24).
- A mensagem de recuperação de senha (`código inválido ou expirado`) **pode
  confundir** quando o e-mail é digitado errado — considerar mensagem mais clara.

> **Resolvido:** o aviso de vulnerabilidade do **Next.js 13.5.1** foi tratado no PR #66
> (2026-12-13) com o upgrade para **14.2.33** (ver `historico-decisoes.md`).
