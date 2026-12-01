/*
# Apleide — Privilégio de leitura (GRANT) do conteúdo público para o role anon

## Resumo
A migration 20261002000000_anon_read_public_content.sql criou POLÍTICAS de RLS
de SELECT para o role anon nas 7 tabelas de conteúdo público. Porém, no
PostgreSQL/Supabase uma política de RLS só é avaliada DEPOIS que o role passa
na checagem de privilégio de tabela (o GRANT). O role anon NÃO possui nenhum
privilégio de SELECT concedido nessas tabelas (não existe nenhum GRANT no
schema), então o acesso é negado ANTES mesmo da RLS ser consultada — por isso
os jogos continuam sem carregar para os visitantes.

Esta migration concede o privilégio que faltava: USAGE no schema public e
SELECT nas mesmas 7 tabelas de conteúdo público cobertas pela política anterior.

## Tabelas afetadas (apenas conteúdo público)
subjects, games, songs, song_lines, song_line_gaps, literacy_levels,
lotoleitura_words.

## Segurança
- Concede SOMENTE SELECT; nenhum INSERT/UPDATE/DELETE é concedido ao anon.
- NÃO concede nada ao role anon em user_progress nem em profiles; essas
  tabelas com dados de usuário permanecem intocadas.
- Mantém paridade exata com as políticas de RLS já existentes.
- GRANT é naturalmente idempotente (reconceder é no-op) e NÃO destrutivo:
  nenhuma tabela, coluna, dado ou constraint é removida.

## Notas
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- Acesso ao schema public é pré-requisito para alcançar as tabelas.
GRANT USAGE ON SCHEMA public TO anon;

-- Leitura (SELECT) das tabelas de conteúdo público.
GRANT SELECT ON subjects TO anon;
GRANT SELECT ON games TO anon;
GRANT SELECT ON songs TO anon;
GRANT SELECT ON song_lines TO anon;
GRANT SELECT ON song_line_gaps TO anon;
GRANT SELECT ON literacy_levels TO anon;
GRANT SELECT ON lotoleitura_words TO anon;
