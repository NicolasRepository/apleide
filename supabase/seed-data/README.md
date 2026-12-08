# Dados gerados — Fábrica de Palavras e Troca-Letra

`fabrica-troca-letra.json` é a fonte **revisável** (auditável) do banco de
palavras, dos montes com suas listas fechadas e do grafo de vizinhança do
Troca-Letra. Ele é produzido pelo gerador a partir do banco curado em
`scripts/banco-palavras.mjs`.

A fonte curada de palavras fica em `scripts/banco-palavras.mjs`. Para regenerar
tanto este JSON quanto a migration SQL autossuficiente, rode a partir da raiz do
repositório:

```bash
node scripts/gerar-banco-palavras.mjs
```

Isso reescreve:

- `supabase/seed-data/fabrica-troca-letra.json` (este arquivo revisável);
- `supabase/migrations/20261008000000_fabrica_troca_letra.sql` (a migration
  **autossuficiente** aplicada manualmente no Supabase SQL Editor).

O deploy **não** depende de rodar o gerador: o `.sql` já contém todo o conteúdo.
Não edite o `.sql` à mão — ajuste `scripts/banco-palavras.mjs` e rode o gerador.
