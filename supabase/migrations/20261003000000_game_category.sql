/*
# Apleide — Categoria dos jogos

## Resumo
Adiciona uma coluna de categoria (rótulo plano) à tabela games para permitir
a filtragem dos jogos por categoria na interface. Todos os jogos atuais ficam
na categoria 'Alfabetização', que é o foco da plataforma (ver AGENTS.md).

Decisão de modelagem: a coluna `category` é um TEXT dedicado em games, e NÃO
reaproveita a tabela `subjects` (que é o conceito de disciplina, já associado e
exibido com ícone/cor). Um rótulo plano é exatamente o que um filtro de
categoria precisa, mantém o join de subject intacto e evita mexer no schema.

## Alterações
1. games.category TEXT NOT NULL DEFAULT 'Alfabetização'. O DEFAULT garante que
   todas as linhas JÁ existentes recebam 'Alfabetização' automaticamente.
2. Backfill explícito (belt-and-suspenders): qualquer linha sem categoria
   (NULL ou vazia) passa a 'Alfabetização'.
3. Índice idx_games_category para acelerar a filtragem por categoria.

## Notas
- Idempotente (ADD COLUMN IF NOT EXISTS / CREATE INDEX IF NOT EXISTS) e NÃO
  destrutiva: nenhuma tabela, coluna, dado, política RLS ou constraint é
  removida ou enfraquecida.
- RLS não é alterada: a política de SELECT para o papel anon sobre games
  (adicionada anteriormente para visitantes) já cobre a leitura desta coluna.
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- 1. category: idempotente, DEFAULT 'Alfabetização' preenche as linhas existentes
ALTER TABLE games ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Alfabetização';

-- 2. Backfill explícito: garante que nada fique sem categoria
UPDATE games SET category = 'Alfabetização' WHERE category IS NULL OR category = '';

-- 3. Índice para acelerar o filtro por categoria
CREATE INDEX IF NOT EXISTS idx_games_category ON games(category);
