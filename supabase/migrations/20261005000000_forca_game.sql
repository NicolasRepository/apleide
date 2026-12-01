-- supabase/migrations/20261005000000_forca_game.sql
-- Aplicar manualmente no Supabase (SQL Editor). Não roda automaticamente.
--
-- Registra o novo jogo "Jogo da Forca". O conteúdo (palavras/frases) é
-- digitado pela professora na tela do próprio jogo, então não há tabela
-- de dados adicional: basta liberar o novo game_type e inserir a linha do jogo.

ALTER TABLE games DROP CONSTRAINT IF EXISTS games_game_type_check;
ALTER TABLE games ADD CONSTRAINT games_game_type_check
  CHECK (game_type IN (
    'texto_lacunado',
    'texto_fatiado',
    'fatiado_lacunado',
    'lotoleitura_vogais',
    'lotoleitura_consoantes',
    'lotoleitura_completa',
    'forca'
  ));

INSERT INTO games (title, slug, description, subject_id, game_type) VALUES
  ('Jogo da Forca', 'jogo-da-forca', 'Descubra a palavra ou frase sorteada adivinhando uma letra por vez!',
    (SELECT id FROM subjects WHERE slug = 'portugues'), 'forca')
ON CONFLICT (slug) DO NOTHING;
