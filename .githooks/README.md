# Git hooks versionados (`.githooks/`)

Esta pasta guarda hooks de git versionados no repositório (diferente de
`.git/hooks`, que não é versionado). Para o git passar a usar esta pasta,
rode **uma vez por clone**:

```bash
git config core.hooksPath .githooks
```

## `commit-msg`

Trava mecânica da identidade de commit exigida pela seção 3 do
[`AGENTS.md`](../AGENTS.md). Antes de cada commit, o hook confere
`git config user.name` e `git config user.email` e **rejeita o commit**
(sai com código diferente de zero) se a identidade não for exatamente:

- `user.name = NicolasRepository`
- `user.email = nicolasalmeidafaria@gmail.com`

Por quê: evita commits acidentais com a identidade errada (ex.: a identidade
padrão do agente do Kiro), que violariam o fluxo do projeto. O hook é POSIX
`sh`, sem dependências externas.

Se o commit for bloqueado, configure a identidade localmente e tente de novo:

```bash
git config user.name "NicolasRepository"
git config user.email "nicolasalmeidafaria@gmail.com"
```
