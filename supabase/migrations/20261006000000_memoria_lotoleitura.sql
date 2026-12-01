-- supabase/migrations/20261006000000_memoria_lotoleitura.sql
-- Aplicar manualmente no Supabase (SQL Editor). Não roda automaticamente.
--
-- Registra o novo jogo "Jogo da Memoria com Lotoleitura". As cartas (imagens e
-- nomes) reutilizam a tabela lotoleitura_words, então não há tabela de dados
-- adicional: basta liberar o novo game_type e inserir a linha do jogo.

ALTER TABLE games DROP CONSTRAINT IF EXISTS games_game_type_check;
ALTER TABLE games ADD CONSTRAINT games_game_type_check
  CHECK (game_type IN (
    'texto_lacunado',
    'texto_fatiado',
    'fatiado_lacunado',
    'lotoleitura_vogais',
    'lotoleitura_consoantes',
    'lotoleitura_completa',
    'forca',
    'memoria_lotoleitura'
  ));

INSERT INTO games (title, slug, description, subject_id, game_type) VALUES
  ('Jogo da Memoria com Lotoleitura', 'memoria-lotoleitura', 'Encontre os pares ligando cada imagem ao seu nome escrito!',
    (SELECT id FROM subjects WHERE slug = 'portugues'), 'memoria_lotoleitura')
ON CONFLICT (slug) DO NOTHING;
