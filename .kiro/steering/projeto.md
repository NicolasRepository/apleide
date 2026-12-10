---
inclusion: always
---

# Projeto Apleide — regras para agentes

> **ANTES DE QUALQUER COISA: trabalhe a partir da `develop` ATUALIZADA.**
> No início de toda tarefa, garanta que está na branch `develop` com as últimas
> alterações antes de ler o `AGENTS.md` e começar o trabalho:
>
> ```bash
> git checkout develop && git pull
> ```
>
> As regras autoritativas são as da `develop`, **não** as da `main`: o usuário
> pode ter alterações na `develop` ainda não promovidas para a `main`. Isso vale
> tanto rodando o Kiro localmente quanto em sandbox com o repositório clonado.

## Fonte única das regras

Leia o [`AGENTS.md`](../../AGENTS.md) (na versão da `develop`) no início de cada
tarefa e siga-o como fonte única de verdade das regras do projeto. Este steering
é apenas um ponteiro curto — não duplica o guia.

## Pontos inegociáveis (detalhe completo no `AGENTS.md`)

- **Fluxo de branches:** `issue/*` → `develop` → `main`. Toda `issue/*` nasce a
  partir da `develop`. Nunca commite direto em `main` nem em `develop`. (Seção 2
  do `AGENTS.md`.)
- **Identidade de commit:** confira antes de cada commit que `user.name` é
  `NicolasRepository` e `user.email` é `nicolasalmeidafaria@gmail.com`;
  configure localmente no repo se divergir. (Seção 3 do `AGENTS.md`.)
- **Registro vivo:** ao fim de todo lote, acrescente uma nota datada no topo de
  [`anotacoes/historico-decisoes.md`](../../anotacoes/historico-decisoes.md).
  (Seção 7 do `AGENTS.md`.)
