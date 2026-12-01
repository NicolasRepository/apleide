/*
# Apleide — Leitura pública do conteúdo para visitantes (role anon)

## Resumo
Libera a LEITURA (SELECT) do conteúdo público para o papel anon (visitantes
sem login), além do papel authenticated que já tinha acesso. Hoje todas as
políticas de SELECT das tabelas de conteúdo estão escopadas apenas em
`TO authenticated`, então o role anon (usado pelo cliente anônimo do navegador)
não lê NADA e, por isso, os jogos não carregam para os visitantes.

## Tabelas afetadas (apenas conteúdo público)
subjects, games, songs, song_lines, song_line_gaps, literacy_levels,
lotoleitura_words.

Cada política de SELECT existente é recriada com o MESMO nome, mudando somente
o alvo de `TO authenticated` para `TO anon, authenticated`. A cláusula
USING (true) é mantida, pois esse conteúdo já era legível por qualquer usuário
autenticado.

## Segurança
- NÃO altera nenhuma política de escrita (INSERT/UPDATE/DELETE/ALL); a escrita
  continua restrita a usuario_autorizado / usuario_admin.
- NÃO concede nenhum acesso ao role anon em user_progress nem em profiles;
  essas tabelas com dados de usuário permanecem intocadas.
- Idempotente (DROP POLICY IF EXISTS antes de CREATE POLICY) e NÃO destrutiva:
  nenhuma tabela, coluna, dado ou constraint é removida.

## Notas
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- SUBJECTS
DROP POLICY IF EXISTS "select_subjects" ON subjects;
CREATE POLICY "select_subjects" ON subjects
  FOR SELECT TO anon, authenticated USING (true);

-- GAMES
DROP POLICY IF EXISTS "select_games" ON games;
CREATE POLICY "select_games" ON games
  FOR SELECT TO anon, authenticated USING (true);

-- SONGS
DROP POLICY IF EXISTS "select_songs" ON songs;
CREATE POLICY "select_songs" ON songs
  FOR SELECT TO anon, authenticated USING (true);

-- SONG_LINES
DROP POLICY IF EXISTS "select_song_lines" ON song_lines;
CREATE POLICY "select_song_lines" ON song_lines
  FOR SELECT TO anon, authenticated USING (true);

-- SONG_LINE_GAPS
DROP POLICY IF EXISTS "select_song_line_gaps" ON song_line_gaps;
CREATE POLICY "select_song_line_gaps" ON song_line_gaps
  FOR SELECT TO anon, authenticated USING (true);

-- LITERACY_LEVELS
DROP POLICY IF EXISTS "select_literacy_levels" ON literacy_levels;
CREATE POLICY "select_literacy_levels" ON literacy_levels
  FOR SELECT TO anon, authenticated USING (true);

-- LOTOLEITURA_WORDS
DROP POLICY IF EXISTS "select_lotoleitura_words" ON lotoleitura_words;
CREATE POLICY "select_lotoleitura_words" ON lotoleitura_words
  FOR SELECT TO anon, authenticated USING (true);
