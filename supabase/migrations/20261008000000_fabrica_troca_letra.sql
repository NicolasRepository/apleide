-- supabase/migrations/20261008000000_fabrica_troca_letra.sql
-- Aplicar manualmente no Supabase (SQL Editor). Nao roda automaticamente.
--
-- GERADO por scripts/gerar-banco-palavras.mjs (node scripts/gerar-banco-palavras.mjs).
-- NAO editar a mao: re-rodar o gerador. O SQL abaixo e autossuficiente
-- (o deploy nao depende do gerador).
--
-- Cria as tabelas de conteudo dos jogos "Fabrica de Palavras" e
-- "Troca-Letra", com RLS no padrao do projeto (leitura publica para
-- anon+authenticated; escrita apenas para usuario_autorizado/usuario_admin),
-- libera os novos game_type e insere as linhas em games, alem de semear
-- o banco curado de palavras, os montes e o grafo de vizinhanca.

-- palavras
CREATE TABLE IF NOT EXISTS palavras (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word       TEXT NOT NULL,
  length     INT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE palavras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_palavras" ON palavras;
CREATE POLICY "select_palavras" ON palavras
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "write_palavras_authorized" ON palavras;
CREATE POLICY "write_palavras_authorized" ON palavras
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));

-- fabrica_montes
CREATE TABLE IF NOT EXISTS fabrica_montes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  letras     TEXT NOT NULL,
  rotulo     TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE fabrica_montes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_fabrica_montes" ON fabrica_montes;
CREATE POLICY "select_fabrica_montes" ON fabrica_montes
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "write_fabrica_montes_authorized" ON fabrica_montes;
CREATE POLICY "write_fabrica_montes_authorized" ON fabrica_montes
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));

-- fabrica_monte_palavras
CREATE TABLE IF NOT EXISTS fabrica_monte_palavras (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monte_id UUID REFERENCES fabrica_montes(id) ON DELETE CASCADE,
  word     TEXT NOT NULL
);
ALTER TABLE fabrica_monte_palavras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_fabrica_monte_palavras" ON fabrica_monte_palavras;
CREATE POLICY "select_fabrica_monte_palavras" ON fabrica_monte_palavras
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "write_fabrica_monte_palavras_authorized" ON fabrica_monte_palavras;
CREATE POLICY "write_fabrica_monte_palavras_authorized" ON fabrica_monte_palavras
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));

-- troca_letra_cadeias
CREATE TABLE IF NOT EXISTS troca_letra_cadeias (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  palavra_inicial TEXT NOT NULL,
  tamanho_alvo   INT NOT NULL DEFAULT 5,
  created_at     TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE troca_letra_cadeias ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_troca_letra_cadeias" ON troca_letra_cadeias;
CREATE POLICY "select_troca_letra_cadeias" ON troca_letra_cadeias
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "write_troca_letra_cadeias_authorized" ON troca_letra_cadeias;
CREATE POLICY "write_troca_letra_cadeias_authorized" ON troca_letra_cadeias
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));

-- troca_letra_vizinhancas
CREATE TABLE IF NOT EXISTS troca_letra_vizinhancas (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  palavra TEXT NOT NULL,
  vizinha TEXT NOT NULL
);
ALTER TABLE troca_letra_vizinhancas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_troca_letra_vizinhancas" ON troca_letra_vizinhancas;
CREATE POLICY "select_troca_letra_vizinhancas" ON troca_letra_vizinhancas
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "write_troca_letra_vizinhancas_authorized" ON troca_letra_vizinhancas;
CREATE POLICY "write_troca_letra_vizinhancas_authorized" ON troca_letra_vizinhancas
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));

-- Indices de apoio
CREATE INDEX IF NOT EXISTS idx_fabrica_monte_palavras_monte ON fabrica_monte_palavras(monte_id);
CREATE INDEX IF NOT EXISTS idx_troca_letra_vizinhancas_palavra ON troca_letra_vizinhancas(palavra);
CREATE INDEX IF NOT EXISTS idx_palavras_length ON palavras(length);

-- Libera os novos game_type (recria a CHECK com a lista completa)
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
    'memoria_lotoleitura',
    'fabrica_palavras',
    'troca_letra'
  ));

INSERT INTO games (title, slug, description, subject_id, game_type) VALUES
  ('Fabrica de Palavras', 'fabrica-de-palavras', 'Arraste as letras do monte e descubra todas as palavras escondidas!',
    (SELECT id FROM subjects WHERE slug = 'portugues'), 'fabrica_palavras'),
  ('Troca-Letra', 'troca-letra', 'Troque uma letra de cada vez e forme uma nova palavra na corrente!',
    (SELECT id FROM subjects WHERE slug = 'portugues'), 'troca_letra')
ON CONFLICT (slug) DO NOTHING;

-- Banco curado de palavras (1443 palavras)
TRUNCATE palavras;
INSERT INTO palavras (word, length) VALUES
  ('aba', 3),
  ('abaca', 5),
  ('abade', 5),
  ('abafa', 5),
  ('abala', 5),
  ('abana', 5),
  ('abelha', 6),
  ('abraco', 6),
  ('abre', 4),
  ('acaba', 5),
  ('acao', 4),
  ('aceso', 5),
  ('acha', 4),
  ('acho', 4),
  ('acido', 5),
  ('adaga', 5),
  ('adega', 5),
  ('adere', 5),
  ('adoca', 5),
  ('afaga', 5),
  ('afina', 5),
  ('afita', 5),
  ('agita', 5),
  ('agora', 5),
  ('agua', 4),
  ('aguda', 5),
  ('agulha', 6),
  ('ajuda', 5),
  ('ala', 3),
  ('alada', 5),
  ('alado', 5),
  ('alama', 5),
  ('aldeia', 6),
  ('aldia', 5),
  ('aleta', 5),
  ('alfa', 4),
  ('alface', 6),
  ('alga', 4),
  ('algod', 5),
  ('alias', 5);
INSERT INTO palavras (word, length) VALUES
  ('aline', 5),
  ('alma', 4),
  ('alto', 4),
  ('aluga', 5),
  ('aluno', 5),
  ('ama', 3),
  ('amada', 5),
  ('amado', 5),
  ('amar', 4),
  ('amara', 5),
  ('ameba', 5),
  ('amiga', 5),
  ('amigo', 5),
  ('amor', 4),
  ('amora', 5),
  ('ampla', 5),
  ('amplo', 5),
  ('andar', 5),
  ('anel', 4),
  ('anela', 5),
  ('anil', 4),
  ('anima', 5),
  ('anja', 4),
  ('anjo', 4),
  ('ano', 3),
  ('anta', 4),
  ('anzol', 5),
  ('apaga', 5),
  ('apara', 5),
  ('apega', 5),
  ('apita', 5),
  ('aposta', 6),
  ('aquela', 6),
  ('aquele', 6),
  ('aqui', 4),
  ('ar', 2),
  ('arame', 5),
  ('arar', 4),
  ('arara', 5),
  ('arco', 4);
INSERT INTO palavras (word, length) VALUES
  ('area', 4),
  ('areia', 5),
  ('arena', 5),
  ('aro', 3),
  ('aroma', 5),
  ('arroz', 5),
  ('as', 2),
  ('asa', 3),
  ('assa', 4),
  ('ata', 3),
  ('ataca', 5),
  ('atira', 5),
  ('atoa', 4),
  ('atriz', 5),
  ('atual', 5),
  ('aula', 4),
  ('auto', 4),
  ('ave', 3),
  ('aveia', 5),
  ('aviao', 5),
  ('avisa', 5),
  ('aviso', 5),
  ('avoa', 4),
  ('azeda', 5),
  ('azedo', 5),
  ('azeite', 6),
  ('baba', 4),
  ('babar', 5),
  ('bacia', 5),
  ('bagre', 5),
  ('baila', 5),
  ('baile', 5),
  ('baixa', 5),
  ('baixo', 5),
  ('bala', 4),
  ('balde', 5),
  ('bamba', 5),
  ('bana', 4),
  ('banana', 6),
  ('banca', 5);
INSERT INTO palavras (word, length) VALUES
  ('banco', 5),
  ('banda', 5),
  ('bando', 5),
  ('banha', 5),
  ('banho', 5),
  ('bano', 4),
  ('bar', 3),
  ('barba', 5),
  ('barca', 5),
  ('barco', 5),
  ('barra', 5),
  ('basta', 5),
  ('batata', 6),
  ('bate', 4),
  ('bater', 5),
  ('bea', 3),
  ('bebe', 4),
  ('beber', 5),
  ('beijo', 5),
  ('beira', 5),
  ('bela', 4),
  ('belga', 5),
  ('belo', 4),
  ('benca', 5),
  ('besta', 5),
  ('beta', 4),
  ('bia', 3),
  ('bica', 4),
  ('bicho', 5),
  ('bico', 4),
  ('bife', 4),
  ('bingo', 5),
  ('bispo', 5),
  ('bita', 4),
  ('bloco', 5),
  ('bluza', 5),
  ('boa', 3),
  ('bobo', 4),
  ('boca', 4),
  ('bocado', 6);
INSERT INTO palavras (word, length) VALUES
  ('bode', 4),
  ('boi', 3),
  ('bola', 4),
  ('bolha', 5),
  ('bolo', 4),
  ('bom', 3),
  ('bomba', 5),
  ('bonde', 5),
  ('boneca', 6),
  ('boneco', 6),
  ('bonito', 6),
  ('borda', 5),
  ('boroa', 5),
  ('bota', 4),
  ('botao', 5),
  ('bote', 4),
  ('braco', 5),
  ('branco', 6),
  ('brasa', 5),
  ('bravo', 5),
  ('breve', 5),
  ('brinca', 6),
  ('brisa', 5),
  ('brita', 5),
  ('broca', 5),
  ('bruxa', 5),
  ('bruxo', 5),
  ('bucha', 5),
  ('bue', 3),
  ('bufar', 5),
  ('bule', 4),
  ('buraco', 6),
  ('burro', 5),
  ('busca', 5),
  ('cabe', 4),
  ('caber', 5),
  ('cabide', 6),
  ('cabo', 4),
  ('cabra', 5),
  ('caca', 4);
INSERT INTO palavras (word, length) VALUES
  ('cacao', 5),
  ('cacho', 5),
  ('cacto', 5),
  ('cada', 4),
  ('cadeia', 6),
  ('cadela', 6),
  ('cafe', 4),
  ('caga', 4),
  ('cair', 4),
  ('cais', 4),
  ('caixa', 5),
  ('cal', 3),
  ('cala', 4),
  ('calar', 5),
  ('caldo', 5),
  ('calma', 5),
  ('calmo', 5),
  ('calo', 4),
  ('calor', 5),
  ('calos', 5),
  ('cama', 4),
  ('camelo', 6),
  ('caminho', 7),
  ('campo', 5),
  ('cana', 4),
  ('canal', 5),
  ('canela', 6),
  ('caneta', 6),
  ('canga', 5),
  ('cansa', 5),
  ('canta', 5),
  ('canto', 5),
  ('cao', 3),
  ('capa', 4),
  ('capim', 5),
  ('capital', 7),
  ('capuz', 5),
  ('cara', 4),
  ('careca', 6),
  ('carga', 5);
INSERT INTO palavras (word, length) VALUES
  ('carne', 5),
  ('caro', 4),
  ('carro', 5),
  ('carta', 5),
  ('carteira', 8),
  ('casa', 4),
  ('casaco', 6),
  ('casca', 5),
  ('casco', 5),
  ('caso', 4),
  ('casta', 5),
  ('castelo', 7),
  ('catar', 5),
  ('cava', 4),
  ('cavalo', 6),
  ('cavar', 5),
  ('cebola', 6),
  ('cedo', 4),
  ('cedro', 5),
  ('cegar', 5),
  ('cego', 4),
  ('ceia', 4),
  ('cela', 4),
  ('celia', 5),
  ('cem', 3),
  ('cena', 4),
  ('cenoura', 7),
  ('centro', 6),
  ('cerca', 5),
  ('cereja', 6),
  ('certo', 5),
  ('cesta', 5),
  ('cesto', 5),
  ('ceu', 3),
  ('ceua', 4),
  ('cevada', 6),
  ('cha', 3),
  ('chama', 5),
  ('chao', 4),
  ('chave', 5);
INSERT INTO palavras (word, length) VALUES
  ('cheia', 5),
  ('cheio', 5),
  ('cheque', 6),
  ('chiar', 5),
  ('chico', 5),
  ('chip', 4),
  ('chita', 5),
  ('chuva', 5),
  ('ci', 2),
  ('cidade', 6),
  ('cima', 4),
  ('cinco', 5),
  ('cinema', 6),
  ('cinta', 5),
  ('cinto', 5),
  ('cinza', 5),
  ('circo', 5),
  ('cisne', 5),
  ('clara', 5),
  ('claro', 5),
  ('clima', 5),
  ('clube', 5),
  ('cobra', 5),
  ('cobre', 5),
  ('coco', 4),
  ('coelho', 6),
  ('cofre', 5),
  ('cola', 4),
  ('colar', 5),
  ('colcha', 6),
  ('colega', 6),
  ('colher', 6),
  ('colmeia', 7),
  ('colo', 4),
  ('coluna', 6),
  ('come', 4),
  ('comida', 6),
  ('como', 4),
  ('conta', 5),
  ('conto', 5);
INSERT INTO palavras (word, length) VALUES
  ('copa', 4),
  ('copia', 5),
  ('copo', 4),
  ('cor', 3),
  ('cora', 4),
  ('coracao', 7),
  ('corda', 5),
  ('coroa', 5),
  ('corpo', 5),
  ('corre', 5),
  ('cortar', 6),
  ('corte', 5),
  ('coruja', 6),
  ('costa', 5),
  ('couve', 5),
  ('cova', 4),
  ('coxa', 4),
  ('cozer', 5),
  ('crava', 5),
  ('creme', 5),
  ('crente', 6),
  ('cria', 4),
  ('crina', 5),
  ('crista', 6),
  ('cru', 3),
  ('crua', 4),
  ('crue', 4),
  ('cua', 3),
  ('cuba', 4),
  ('cubo', 4),
  ('cuia', 4),
  ('cuidar', 6),
  ('culpa', 5),
  ('cume', 4),
  ('cunha', 5),
  ('cura', 4),
  ('curto', 5),
  ('curva', 5),
  ('custa', 5),
  ('dado', 4);
INSERT INTO palavras (word, length) VALUES
  ('dama', 4),
  ('danca', 5),
  ('dancar', 6),
  ('dar', 3),
  ('dardo', 5),
  ('data', 4),
  ('de', 2),
  ('dedal', 5),
  ('dede', 4),
  ('dedo', 4),
  ('deia', 4),
  ('deita', 5),
  ('deixa', 5),
  ('deixar', 6),
  ('dente', 5),
  ('dentro', 6),
  ('depois', 6),
  ('desce', 5),
  ('deserto', 7),
  ('deus', 4),
  ('dever', 5),
  ('dia', 3),
  ('diario', 6),
  ('dica', 4),
  ('dieta', 5),
  ('dinheiro', 8),
  ('disco', 5),
  ('dita', 4),
  ('ditado', 6),
  ('dito', 4),
  ('dividir', 7),
  ('do', 2),
  ('doa', 3),
  ('doado', 5),
  ('dobra', 5),
  ('doce', 4),
  ('doente', 6),
  ('doer', 4),
  ('doido', 5),
  ('dois', 4);
INSERT INTO palavras (word, length) VALUES
  ('domingo', 7),
  ('dona', 4),
  ('dono', 4),
  ('dor', 3),
  ('dorme', 5),
  ('dormir', 6),
  ('dose', 4),
  ('doze', 4),
  ('dragao', 6),
  ('dua', 3),
  ('duas', 4),
  ('duna', 4),
  ('duque', 5),
  ('duro', 4),
  ('echo', 4),
  ('eco', 3),
  ('eixo', 4),
  ('ela', 3),
  ('elas', 4),
  ('ele', 3),
  ('elenco', 6),
  ('eles', 4),
  ('elo', 3),
  ('elogio', 6),
  ('ema', 3),
  ('emitir', 6),
  ('enfim', 5),
  ('enorme', 6),
  ('entao', 5),
  ('entra', 5),
  ('enviar', 6),
  ('erva', 4),
  ('escada', 6),
  ('escola', 6),
  ('escova', 6),
  ('escrita', 7),
  ('espada', 6),
  ('espelho', 7),
  ('esponja', 7),
  ('esposa', 6);
INSERT INTO palavras (word, length) VALUES
  ('esposo', 6),
  ('esta', 4),
  ('estaca', 6),
  ('estanho', 7),
  ('este', 4),
  ('estrela', 7),
  ('estudo', 6),
  ('eu', 2),
  ('exame', 5),
  ('extra', 5),
  ('fabrica', 7),
  ('faca', 4),
  ('facada', 6),
  ('facil', 5),
  ('fada', 4),
  ('faixa', 5),
  ('fala', 4),
  ('falar', 5),
  ('falha', 5),
  ('falso', 5),
  ('fama', 4),
  ('farda', 5),
  ('farelo', 6),
  ('farinha', 7),
  ('farol', 5),
  ('fase', 4),
  ('fatia', 5),
  ('fato', 4),
  ('fava', 4),
  ('favela', 6),
  ('favor', 5),
  ('faz', 3),
  ('fazenda', 7),
  ('fazer', 5),
  ('fe', 2),
  ('febre', 5),
  ('fechar', 6),
  ('feia', 4),
  ('feijao', 6),
  ('feio', 4);
INSERT INTO palavras (word, length) VALUES
  ('feira', 5),
  ('feixe', 5),
  ('feliz', 5),
  ('feltro', 6),
  ('ferida', 6),
  ('ferro', 5),
  ('festa', 5),
  ('fi', 2),
  ('fiapo', 5),
  ('fibra', 5),
  ('fica', 4),
  ('ficar', 5),
  ('figo', 4),
  ('figura', 6),
  ('fila', 4),
  ('filha', 5),
  ('filho', 5),
  ('filme', 5),
  ('filtro', 6),
  ('fim', 3),
  ('final', 5),
  ('fino', 4),
  ('fio', 3),
  ('fita', 4),
  ('fixar', 5),
  ('flauta', 6),
  ('flecha', 6),
  ('floco', 5),
  ('flor', 4),
  ('foca', 4),
  ('fofo', 4),
  ('fogo', 4),
  ('folga', 5),
  ('folha', 5),
  ('fome', 4),
  ('fone', 4),
  ('fonte', 5),
  ('fora', 4),
  ('forca', 5),
  ('forma', 5);
INSERT INTO palavras (word, length) VALUES
  ('forno', 5),
  ('forte', 5),
  ('fosco', 5),
  ('fosforo', 7),
  ('fossa', 5),
  ('foto', 4),
  ('fraco', 5),
  ('frango', 6),
  ('franja', 6),
  ('frase', 5),
  ('frente', 6),
  ('fresco', 6),
  ('frio', 4),
  ('frito', 5),
  ('fronha', 6),
  ('fruta', 5),
  ('fuba', 4),
  ('fubeca', 6),
  ('fuga', 4),
  ('fui', 3),
  ('fumaca', 6),
  ('funil', 5),
  ('furar', 5),
  ('furia', 5),
  ('furo', 4),
  ('gabar', 5),
  ('gado', 4),
  ('gaia', 4),
  ('gaiola', 6),
  ('gaita', 5),
  ('gala', 4),
  ('galho', 5),
  ('galinha', 7),
  ('galo', 4),
  ('gana', 4),
  ('ganhar', 6),
  ('ganso', 5),
  ('garca', 5),
  ('garfo', 5),
  ('garota', 6);
INSERT INTO palavras (word, length) VALUES
  ('garoto', 6),
  ('gasto', 5),
  ('gato', 4),
  ('gaveta', 6),
  ('gaze', 4),
  ('geada', 5),
  ('gela', 4),
  ('gelado', 6),
  ('gelo', 4),
  ('gema', 4),
  ('gente', 5),
  ('gesso', 5),
  ('gibi', 4),
  ('gira', 4),
  ('girafa', 6),
  ('girar', 5),
  ('giro', 4),
  ('globo', 5),
  ('goela', 5),
  ('gol', 3),
  ('gola', 4),
  ('gole', 4),
  ('golfo', 5),
  ('gordo', 5),
  ('gorro', 5),
  ('gosta', 5),
  ('gosto', 5),
  ('gota', 4),
  ('graca', 5),
  ('grade', 5),
  ('grama', 5),
  ('grana', 5),
  ('grande', 6),
  ('grao', 4),
  ('grau', 4),
  ('grave', 5),
  ('graxa', 5),
  ('greve', 5),
  ('grilo', 5),
  ('gripe', 5);
INSERT INTO palavras (word, length) VALUES
  ('grito', 5),
  ('groselha', 8),
  ('grude', 5),
  ('grupo', 5),
  ('gruta', 5),
  ('guache', 6),
  ('guarda', 6),
  ('guerra', 6),
  ('guia', 4),
  ('guri', 4),
  ('homem', 5),
  ('honra', 5),
  ('hora', 4),
  ('horta', 5),
  ('humano', 6),
  ('humilde', 7),
  ('iate', 4),
  ('ideia', 5),
  ('idoso', 5),
  ('igreja', 6),
  ('igual', 5),
  ('ilha', 4),
  ('imagem', 6),
  ('imita', 5),
  ('imovel', 6),
  ('imprime', 7),
  ('inchar', 6),
  ('incrivel', 8),
  ('index', 5),
  ('infantil', 8),
  ('inicio', 6),
  ('inseto', 6),
  ('inteiro', 7),
  ('inverno', 7),
  ('ioga', 4),
  ('ira', 3),
  ('iria', 4),
  ('irma', 4),
  ('irmao', 5),
  ('isca', 4);
INSERT INTO palavras (word, length) VALUES
  ('jaca', 4),
  ('jacare', 6),
  ('jamais', 6),
  ('janela', 6),
  ('jantar', 6),
  ('jardim', 6),
  ('jarra', 5),
  ('jarro', 5),
  ('jato', 4),
  ('jaula', 5),
  ('jeca', 4),
  ('jeito', 5),
  ('jia', 3),
  ('joelho', 6),
  ('joga', 4),
  ('jogar', 5),
  ('jogo', 4),
  ('joia', 4),
  ('jornal', 6),
  ('jovem', 5),
  ('juba', 4),
  ('juiz', 4),
  ('junta', 5),
  ('junto', 5),
  ('jurar', 5),
  ('juro', 4),
  ('justo', 5),
  ('kiwi', 4),
  ('la', 2),
  ('lacrar', 6),
  ('lada', 4),
  ('ladrao', 6),
  ('lagarto', 7),
  ('lago', 4),
  ('lagoa', 5),
  ('laje', 4),
  ('lama', 4),
  ('lanca', 5),
  ('lanche', 6),
  ('lapis', 5);
INSERT INTO palavras (word, length) VALUES
  ('laranja', 7),
  ('lareira', 7),
  ('largo', 5),
  ('larva', 5),
  ('lasca', 5),
  ('lata', 4),
  ('latir', 5),
  ('lavar', 5),
  ('lave', 4),
  ('lavo', 4),
  ('le', 2),
  ('leao', 4),
  ('lega', 4),
  ('legal', 5),
  ('lei', 3),
  ('leite', 5),
  ('leitura', 7),
  ('lema', 4),
  ('lembra', 6),
  ('leme', 4),
  ('lenco', 5),
  ('lenha', 5),
  ('lente', 5),
  ('lento', 5),
  ('leoa', 4),
  ('letra', 5),
  ('leva', 4),
  ('levar', 5),
  ('leve', 4),
  ('levo', 4),
  ('li', 2),
  ('lida', 4),
  ('liga', 4),
  ('ligar', 5),
  ('lima', 4),
  ('limao', 5),
  ('limo', 4),
  ('limpa', 5),
  ('limpo', 5),
  ('lindo', 5);
INSERT INTO palavras (word, length) VALUES
  ('linha', 5),
  ('lira', 4),
  ('liso', 4),
  ('lista', 5),
  ('livre', 5),
  ('livro', 5),
  ('lixa', 4),
  ('lixo', 4),
  ('lo', 2),
  ('lobo', 4),
  ('logo', 4),
  ('loja', 4),
  ('lona', 4),
  ('longe', 5),
  ('louco', 5),
  ('louro', 5),
  ('lousa', 5),
  ('lu', 2),
  ('lua', 3),
  ('luar', 4),
  ('lugar', 5),
  ('luta', 4),
  ('lutar', 5),
  ('luva', 4),
  ('luxo', 4),
  ('luz', 3),
  ('ma', 2),
  ('maca', 4),
  ('maceta', 6),
  ('macia', 5),
  ('macio', 5),
  ('maco', 4),
  ('madeira', 7),
  ('maduro', 6),
  ('magia', 5),
  ('mago', 4),
  ('magro', 5),
  ('maia', 4),
  ('maior', 5),
  ('mal', 3);
INSERT INTO palavras (word, length) VALUES
  ('mala', 4),
  ('malha', 5),
  ('maluco', 6),
  ('mamae', 5),
  ('mana', 4),
  ('manada', 6),
  ('manca', 5),
  ('mancha', 6),
  ('manda', 5),
  ('manga', 5),
  ('mangue', 6),
  ('manha', 5),
  ('manho', 5),
  ('mano', 4),
  ('manso', 5),
  ('manta', 5),
  ('mao', 3),
  ('mapa', 4),
  ('maquina', 7),
  ('mar', 3),
  ('marca', 5),
  ('maria', 5),
  ('marido', 6),
  ('marisco', 7),
  ('martelo', 7),
  ('massa', 5),
  ('mata', 4),
  ('mato', 4),
  ('me', 2),
  ('medir', 5),
  ('medo', 4),
  ('meia', 4),
  ('meiga', 5),
  ('meigo', 5),
  ('meio', 4),
  ('mel', 3),
  ('mela', 4),
  ('melancia', 8),
  ('melao', 5),
  ('membro', 6);
INSERT INTO palavras (word, length) VALUES
  ('menina', 6),
  ('menino', 6),
  ('menor', 5),
  ('mentira', 7),
  ('mercado', 7),
  ('mergulho', 8),
  ('mes', 3),
  ('mesa', 4),
  ('meta', 4),
  ('metro', 5),
  ('meu', 3),
  ('mica', 4),
  ('mico', 4),
  ('migalha', 7),
  ('mika', 4),
  ('mil', 3),
  ('mila', 4),
  ('milho', 5),
  ('mim', 3),
  ('mimo', 4),
  ('mina', 4),
  ('mingau', 6),
  ('minhoca', 7),
  ('miolo', 5),
  ('mira', 4),
  ('mirar', 5),
  ('misto', 5),
  ('moa', 3),
  ('mocho', 5),
  ('moda', 4),
  ('moeda', 5),
  ('moer', 4),
  ('mofo', 4),
  ('moinho', 6),
  ('mola', 4),
  ('molde', 5),
  ('mole', 4),
  ('molho', 5),
  ('monge', 5),
  ('mono', 4);
INSERT INTO palavras (word, length) VALUES
  ('montanha', 8),
  ('monte', 5),
  ('moo', 3),
  ('mora', 4),
  ('morango', 7),
  ('morar', 5),
  ('morcego', 7),
  ('morde', 5),
  ('morno', 5),
  ('morro', 5),
  ('mostra', 6),
  ('moto', 4),
  ('motor', 5),
  ('muda', 4),
  ('mudar', 5),
  ('mudo', 4),
  ('muito', 5),
  ('mula', 4),
  ('mundo', 5),
  ('muro', 4),
  ('musica', 6),
  ('nabo', 4),
  ('nada', 4),
  ('nadar', 5),
  ('namoro', 6),
  ('nao', 3),
  ('narina', 6),
  ('nariz', 5),
  ('nasce', 5),
  ('nata', 4),
  ('natal', 5),
  ('nave', 4),
  ('navio', 5),
  ('neblina', 7),
  ('nega', 4),
  ('nela', 4),
  ('nele', 4),
  ('neta', 4),
  ('neto', 4),
  ('neve', 4);
INSERT INTO palavras (word, length) VALUES
  ('nina', 4),
  ('ninho', 5),
  ('nino', 4),
  ('nivel', 5),
  ('no', 2),
  ('nobre', 5),
  ('noite', 5),
  ('noiva', 5),
  ('noivo', 5),
  ('nome', 4),
  ('nora', 4),
  ('norte', 5),
  ('nota', 4),
  ('nove', 4),
  ('noventa', 7),
  ('novidade', 8),
  ('novo', 4),
  ('nua', 3),
  ('nuca', 4),
  ('nus', 3),
  ('nuvem', 5),
  ('obra', 4),
  ('oca', 3),
  ('oculos', 6),
  ('oito', 4),
  ('onca', 4),
  ('onda', 4),
  ('onde', 4),
  ('ontem', 5),
  ('onze', 4),
  ('opor', 4),
  ('ora', 3),
  ('ordem', 5),
  ('orelha', 6),
  ('os', 2),
  ('osso', 4),
  ('ostra', 5),
  ('otimo', 5),
  ('ouro', 4),
  ('outono', 6);
INSERT INTO palavras (word, length) VALUES
  ('ovelha', 6),
  ('ovo', 3),
  ('pa', 2),
  ('padaria', 7),
  ('padre', 5),
  ('paga', 4),
  ('pagar', 5),
  ('pago', 4),
  ('pai', 3),
  ('paisagem', 8),
  ('pala', 4),
  ('palco', 5),
  ('palha', 5),
  ('palito', 6),
  ('palma', 5),
  ('panela', 6),
  ('pano', 4),
  ('pao', 3),
  ('papa', 4),
  ('papagaio', 8),
  ('papai', 5),
  ('papel', 5),
  ('par', 3),
  ('para', 4),
  ('parada', 6),
  ('pare', 4),
  ('parede', 6),
  ('parque', 6),
  ('parte', 5),
  ('passa', 5),
  ('passaro', 7),
  ('pasta', 5),
  ('pastel', 6),
  ('pata', 4),
  ('pato', 4),
  ('pava', 4),
  ('paz', 3),
  ('pe', 2),
  ('peba', 4),
  ('peca', 4);
INSERT INTO palavras (word, length) VALUES
  ('pedaco', 6),
  ('pede', 4),
  ('pedi', 4),
  ('pedir', 5),
  ('pedra', 5),
  ('pega', 4),
  ('pegar', 5),
  ('peito', 5),
  ('peixe', 5),
  ('pele', 4),
  ('pena', 4),
  ('penca', 5),
  ('pensa', 5),
  ('pente', 5),
  ('pepino', 6),
  ('pequeno', 7),
  ('pera', 4),
  ('perder', 6),
  ('perna', 5),
  ('peru', 4),
  ('pesa', 4),
  ('pesar', 5),
  ('pesca', 5),
  ('peso', 4),
  ('pessego', 7),
  ('petala', 6),
  ('pia', 3),
  ('piano', 5),
  ('pica', 4),
  ('picar', 5),
  ('pico', 4),
  ('picole', 6),
  ('pilao', 5),
  ('pilha', 5),
  ('piloto', 6),
  ('pina', 4),
  ('pinga', 5),
  ('pingo', 5),
  ('pinha', 5),
  ('pinho', 5);
INSERT INTO palavras (word, length) VALUES
  ('pino', 4),
  ('pinta', 5),
  ('pinto', 5),
  ('pipa', 4),
  ('pipoca', 6),
  ('pira', 4),
  ('pirata', 6),
  ('pisa', 4),
  ('piscina', 7),
  ('piso', 4),
  ('pista', 5),
  ('pito', 4),
  ('plano', 5),
  ('planta', 6),
  ('pluma', 5),
  ('pneu', 4),
  ('poa', 3),
  ('pobre', 5),
  ('poco', 4),
  ('poda', 4),
  ('poder', 5),
  ('poeira', 6),
  ('poema', 5),
  ('poeta', 5),
  ('pole', 4),
  ('polvo', 5),
  ('poma', 4),
  ('pomo', 4),
  ('ponte', 5),
  ('ponto', 5),
  ('popa', 4),
  ('pora', 4),
  ('porca', 5),
  ('porco', 5),
  ('porta', 5),
  ('porteira', 8),
  ('pos', 3),
  ('pose', 4),
  ('posse', 5),
  ('poste', 5);
INSERT INTO palavras (word, length) VALUES
  ('pote', 4),
  ('pouco', 5),
  ('poupa', 5),
  ('praca', 5),
  ('praia', 5),
  ('prancha', 7),
  ('prata', 5),
  ('prato', 5),
  ('prazo', 5),
  ('preco', 5),
  ('prega', 5),
  ('prego', 5),
  ('premio', 6),
  ('prenda', 6),
  ('presa', 5),
  ('preso', 5),
  ('preto', 5),
  ('prima', 5),
  ('primo', 5),
  ('prisao', 6),
  ('proa', 4),
  ('prova', 5),
  ('pua', 3),
  ('pula', 4),
  ('pular', 5),
  ('pulga', 5),
  ('pulo', 4),
  ('pulso', 5),
  ('puma', 4),
  ('punho', 5),
  ('pupila', 6),
  ('pura', 4),
  ('puro', 4),
  ('puxar', 5),
  ('quadra', 6),
  ('quadro', 6),
  ('queda', 5),
  ('queijo', 6),
  ('queimar', 7),
  ('quente', 6);
INSERT INTO palavras (word, length) VALUES
  ('querer', 6),
  ('quieto', 6),
  ('quilo', 5),
  ('quinta', 6),
  ('quintal', 7),
  ('quinze', 6),
  ('rabo', 4),
  ('raca', 4),
  ('rade', 4),
  ('radio', 5),
  ('raia', 4),
  ('rainha', 6),
  ('raio', 4),
  ('raiz', 4),
  ('rala', 4),
  ('ralar', 5),
  ('rama', 4),
  ('ramo', 4),
  ('rancho', 6),
  ('rapa', 4),
  ('rapaz', 5),
  ('rapido', 6),
  ('raposa', 6),
  ('rara', 4),
  ('raro', 4),
  ('raso', 4),
  ('rato', 4),
  ('re', 2),
  ('reco', 4),
  ('rede', 4),
  ('rega', 4),
  ('regar', 5),
  ('rego', 4),
  ('regua', 5),
  ('rei', 3),
  ('reia', 4),
  ('reino', 5),
  ('rela', 4),
  ('relva', 5),
  ('rema', 4);
INSERT INTO palavras (word, length) VALUES
  ('remar', 5),
  ('remedio', 7),
  ('remo', 4),
  ('render', 6),
  ('rente', 5),
  ('repolho', 7),
  ('reta', 4),
  ('reto', 4),
  ('retrato', 7),
  ('reunir', 6),
  ('revista', 7),
  ('ria', 3),
  ('riba', 4),
  ('rica', 4),
  ('rico', 4),
  ('rim', 3),
  ('rima', 4),
  ('rinha', 5),
  ('rio', 3),
  ('rir', 3),
  ('risada', 6),
  ('risco', 5),
  ('riso', 4),
  ('rito', 4),
  ('roca', 4),
  ('rocha', 5),
  ('roda', 4),
  ('rola', 4),
  ('rolha', 5),
  ('rolo', 4),
  ('roma', 4),
  ('rosa', 4),
  ('rosto', 5),
  ('rota', 4),
  ('roubo', 5),
  ('roupa', 5),
  ('roxa', 4),
  ('roxo', 4),
  ('rua', 3),
  ('ruas', 4);
INSERT INTO palavras (word, length) VALUES
  ('ruela', 5),
  ('ruga', 4),
  ('ruim', 4),
  ('rumo', 4),
  ('sabao', 5),
  ('saber', 5),
  ('sabia', 5),
  ('sabor', 5),
  ('saca', 4),
  ('sacar', 5),
  ('saco', 4),
  ('sacola', 6),
  ('sagrado', 7),
  ('saia', 4),
  ('sair', 4),
  ('sal', 3),
  ('sala', 4),
  ('salada', 6),
  ('salao', 5),
  ('salgado', 7),
  ('salsa', 5),
  ('salto', 5),
  ('sanduiche', 9),
  ('sangue', 6),
  ('santo', 5),
  ('sapato', 6),
  ('sapo', 4),
  ('sarda', 5),
  ('saude', 5),
  ('se', 2),
  ('seca', 4),
  ('seco', 4),
  ('seda', 4),
  ('sede', 4),
  ('sei', 3),
  ('sela', 4),
  ('selo', 4),
  ('selva', 5),
  ('semana', 6),
  ('sena', 4);
INSERT INTO palavras (word, length) VALUES
  ('senha', 5),
  ('senhor', 6),
  ('serra', 5),
  ('servir', 6),
  ('sessenta', 8),
  ('seta', 4),
  ('sete', 4),
  ('setenta', 7),
  ('sexta', 5),
  ('silva', 5),
  ('sim', 3),
  ('sino', 4),
  ('sirene', 6),
  ('sitio', 5),
  ('so', 2),
  ('soar', 4),
  ('sobra', 5),
  ('socorro', 7),
  ('soda', 4),
  ('sofa', 4),
  ('sogra', 5),
  ('sogro', 5),
  ('sol', 3),
  ('sola', 4),
  ('soldado', 7),
  ('soltar', 6),
  ('sombra', 6),
  ('sonho', 5),
  ('sono', 4),
  ('sopa', 4),
  ('soprar', 6),
  ('sopro', 5),
  ('sorrir', 6),
  ('sorte', 5),
  ('sorvete', 7),
  ('sou', 3),
  ('sua', 3),
  ('subir', 5),
  ('suco', 4),
  ('sujar', 5);
INSERT INTO palavras (word, length) VALUES
  ('sujo', 4),
  ('sumir', 5),
  ('suor', 4),
  ('surdo', 5),
  ('surfe', 5),
  ('surpresa', 8),
  ('susto', 5),
  ('tabu', 4),
  ('tabua', 5),
  ('taca', 4),
  ('tacho', 5),
  ('taco', 4),
  ('tala', 4),
  ('talco', 5),
  ('talo', 4),
  ('tamanho', 7),
  ('tambor', 6),
  ('tampa', 5),
  ('tanque', 6),
  ('tao', 3),
  ('tapa', 4),
  ('tapete', 6),
  ('tara', 4),
  ('tarde', 5),
  ('tato', 4),
  ('tatu', 4),
  ('te', 2),
  ('teatro', 6),
  ('teca', 4),
  ('tecido', 6),
  ('teclado', 7),
  ('teia', 4),
  ('teima', 5),
  ('tela', 4),
  ('telha', 5),
  ('tem', 3),
  ('tema', 4),
  ('teme', 4),
  ('tempo', 5),
  ('tenda', 5);
INSERT INTO palavras (word, length) VALUES
  ('tenis', 5),
  ('tenro', 5),
  ('terno', 5),
  ('terra', 5),
  ('teto', 4),
  ('teu', 3),
  ('texto', 5),
  ('tia', 3),
  ('tias', 4),
  ('tigela', 6),
  ('tigre', 5),
  ('tijolo', 6),
  ('time', 4),
  ('tina', 4),
  ('tinta', 5),
  ('tio', 3),
  ('tipo', 4),
  ('tira', 4),
  ('tirar', 5),
  ('tiro', 4),
  ('toalha', 6),
  ('toca', 4),
  ('tocar', 5),
  ('toco', 4),
  ('toda', 4),
  ('todo', 4),
  ('toga', 4),
  ('tom', 3),
  ('tomada', 6),
  ('tomate', 6),
  ('tona', 4),
  ('tonel', 5),
  ('tono', 4),
  ('topa', 4),
  ('topo', 4),
  ('tora', 4),
  ('tordo', 5),
  ('toro', 4),
  ('torre', 5),
  ('torta', 5);
INSERT INTO palavras (word, length) VALUES
  ('torto', 5),
  ('tosa', 4),
  ('tosse', 5),
  ('touca', 5),
  ('touro', 5),
  ('trabalho', 8),
  ('traca', 5),
  ('trago', 5),
  ('trator', 6),
  ('trave', 5),
  ('trem', 4),
  ('treno', 5),
  ('tres', 4),
  ('trevo', 5),
  ('triangulo', 9),
  ('tribo', 5),
  ('trigo', 5),
  ('trilho', 6),
  ('trinta', 6),
  ('tripa', 5),
  ('triste', 6),
  ('troca', 5),
  ('troco', 5),
  ('tromba', 6),
  ('trono', 5),
  ('tropa', 5),
  ('trovao', 6),
  ('tua', 3),
  ('tuba', 4),
  ('tubo', 4),
  ('tucano', 6),
  ('tudo', 4),
  ('tulipa', 6),
  ('tuna', 4),
  ('tunel', 5),
  ('turma', 5),
  ('ufa', 3),
  ('ultimo', 6),
  ('unha', 4),
  ('uniao', 5);
INSERT INTO palavras (word, length) VALUES
  ('unir', 4),
  ('urna', 4),
  ('urso', 4),
  ('urtiga', 6),
  ('usar', 4),
  ('uva', 3),
  ('vaca', 4),
  ('vacina', 6),
  ('vaga', 4),
  ('vagao', 5),
  ('vagar', 5),
  ('vago', 4),
  ('vala', 4),
  ('vale', 4),
  ('valor', 5),
  ('vapor', 5),
  ('vara', 4),
  ('varal', 5),
  ('varanda', 7),
  ('vareta', 6),
  ('vario', 5),
  ('vaso', 4),
  ('vassoura', 8),
  ('vazio', 5),
  ('veado', 5),
  ('vela', 4),
  ('velho', 5),
  ('velo', 4),
  ('veloz', 5),
  ('vena', 4),
  ('vencer', 6),
  ('venda', 5),
  ('vento', 5),
  ('ventre', 6),
  ('ver', 3),
  ('vera', 4),
  ('verao', 5),
  ('verde', 5),
  ('verme', 5),
  ('vespa', 5);
INSERT INTO palavras (word, length) VALUES
  ('vestido', 7),
  ('vestir', 6),
  ('vez', 3),
  ('via', 3),
  ('viagem', 6),
  ('vida', 4),
  ('vidro', 5),
  ('viela', 5),
  ('vila', 4),
  ('vim', 3),
  ('vime', 4),
  ('vinagre', 7),
  ('vinho', 5),
  ('vinte', 5),
  ('violao', 6),
  ('violino', 7),
  ('vira', 4),
  ('virar', 5),
  ('visita', 6),
  ('vitamina', 8),
  ('vitoria', 7),
  ('viva', 4),
  ('vivo', 4),
  ('vizinho', 7),
  ('voa', 3),
  ('voar', 4),
  ('voce', 4),
  ('volante', 7),
  ('volta', 5),
  ('voltar', 6),
  ('voo', 3),
  ('vota', 4),
  ('votar', 5),
  ('voto', 4),
  ('vou', 3),
  ('vovo', 4),
  ('vovoa', 5),
  ('zebra', 5),
  ('zero', 4),
  ('zinco', 5);
INSERT INTO palavras (word, length) VALUES
  ('zona', 4),
  ('zumbi', 5),
  ('zumbido', 7);

-- Montes da Fabrica (40 montes) e suas listas fechadas
TRUNCATE fabrica_monte_palavras;
TRUNCATE fabrica_montes CASCADE;
WITH novos_montes (letras, rotulo) AS (
  VALUES
    ('abraco', 'abraco'),
    ('branco', 'branco'),
    ('buraco', 'buraco'),
    ('camelo', 'camelo'),
    ('carteira', 'carteira'),
    ('castelo', 'castelo'),
    ('cenoura', 'cenoura'),
    ('colega', 'colega'),
    ('colmeia', 'colmeia'),
    ('escola', 'escola'),
    ('escrita', 'escrita'),
    ('fabrica', 'fabrica'),
    ('groselha', 'groselha'),
    ('lagarto', 'lagarto'),
    ('leitura', 'leitura'),
    ('madeira', 'madeira'),
    ('maduro', 'maduro'),
    ('marido', 'marido'),
    ('marisco', 'marisco'),
    ('martelo', 'martelo'),
    ('melancia', 'melancia'),
    ('mentira', 'mentira'),
    ('mercado', 'mercado'),
    ('montanha', 'montanha'),
    ('morango', 'morango'),
    ('mostra', 'mostra'),
    ('novidade', 'novidade'),
    ('paisagem', 'paisagem'),
    ('porteira', 'porteira'),
    ('prisao', 'prisao'),
    ('rapido', 'rapido'),
    ('revista', 'revista'),
    ('sanduiche', 'sanduiche'),
    ('tambor', 'tambor'),
    ('teclado', 'teclado'),
    ('trabalho', 'trabalho'),
    ('triangulo', 'triangulo'),
    ('vassoura', 'vassoura'),
    ('vitoria', 'vitoria'),
    ('volante', 'volante')
),
inseridos AS (
  INSERT INTO fabrica_montes (letras, rotulo)
  SELECT letras, rotulo FROM novos_montes
  RETURNING id, letras
)
INSERT INTO fabrica_monte_palavras (monte_id, word)
  SELECT id, 'aba' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'abraco' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'acao' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'barca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'barco' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'boa' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'boca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'braco' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'broca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cabo' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cabra' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cara' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cobra' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'obra' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'rabo' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'raca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'abraco'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'banco' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'bano' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'barco' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'boa' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'boca' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'braco' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'branco' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'broca' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'cabo' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'cobra' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'nabo' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'nora' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'obra' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'onca' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'rabo' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'branco'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'barco' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'boa' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'boca' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'braco' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'broca' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'buraco' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cabo' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cobra' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cru' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'crua' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cua' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cuba' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cubo' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cura' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'obra' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'rabo' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'buraco'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'calmo' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'camelo' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'cem' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'come' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'lema' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'maco' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mal' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mel' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mela' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'melao' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mola' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'mole' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'camelo'
UNION ALL
  SELECT id, 'arar' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'area' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'areia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'ata' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'atira' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'cair' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'cara' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'carta' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'carteira' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'catar' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'ceia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'cria' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'raca' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'raia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'rara' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'rica' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'rir' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'taca' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'tara' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'teca' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'terra' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'tirar' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'traca' FROM inseridos WHERE letras = 'carteira'
UNION ALL
  SELECT id, 'aceso' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'calos' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'caso' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'castelo' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cesta' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cesto' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'costa' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'elas' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'escola' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'esta' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'saco' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'sal' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'salto' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'seca' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'seco' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'sela' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'selo' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'seta' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'sol' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'sola' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'taco' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'talco' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'teca' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'tela' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'toca' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'tosa' FROM inseridos WHERE letras = 'castelo'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'carne' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cena' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cenoura' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'ceu' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'ceua' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cru' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'crua' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'crue' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cua' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cura' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'nora' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'nua' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'nuca' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'onca' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'reco' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'urna' FROM inseridos WHERE letras = 'cenoura'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'cego' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'colega' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'galo' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'gela' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'gelo' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'goela' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'gol' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'gola' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'gole' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'lago' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'lega' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'colega'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'calmo' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'camelo' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'ceia' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'celia' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'cem' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'cima' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'clima' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'colmeia' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'come' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'lei' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'lema' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'lima' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'limao' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'limo' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'macio' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'maco' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mal' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'meia' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'meio' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mel' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mela' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'melao' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mica' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mico' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mil' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mila' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mola' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'mole' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'colmeia'
UNION ALL
  SELECT id, 'aceso' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'calos' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'caso' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'elas' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'escola' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'saco' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'sal' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'seca' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'seco' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'sela' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'selo' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'sol' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'sola' FROM inseridos WHERE letras = 'escola'
UNION ALL
  SELECT id, 'cair' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'cais' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'ceia' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'cesta' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'cria' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'crista' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'escrita' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'esta' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'isca' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'rica' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'sair' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'seca' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'sei' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'seta' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'teca' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'tias' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'tres' FROM inseridos WHERE letras = 'escrita'
UNION ALL
  SELECT id, 'aba' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'bacia' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'barca' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'bia' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'bica' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'cabra' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'cair' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'cara' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'cria' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'fabrica' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'faca' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'fibra' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'fica' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'ficar' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'raca' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'raia' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'riba' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'rica' FROM inseridos WHERE letras = 'fabrica'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'elas' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'galho' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'galo' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'gela' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'gelo' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'goela' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'gol' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'gola' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'gole' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'grao' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'groselha' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'hora' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'lago' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'largo' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'lega' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'orelha' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'raso' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rega' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rego' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rela' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rola' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rolha' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'rosa' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'sal' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'sela' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'selo' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'soar' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'sogra' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'sol' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'sola' FROM inseridos WHERE letras = 'groselha'
UNION ALL
  SELECT id, 'agora' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'ala' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'alga' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'ata' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'atoa' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'gala' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'galo' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'garota' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'gato' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'gol' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'gola' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'gota' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'grao' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'lagarto' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'lago' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'lagoa' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'largo' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'lata' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'rala' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'rola' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'tala' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'tara' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'toga' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'trago' FROM inseridos WHERE letras = 'lagarto'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'latir' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'lei' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'leitura' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'letra' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'lira' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'lua' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'luar' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'luta' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'lutar' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'rela' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'ruela' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'tela' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'teu' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'tua' FROM inseridos WHERE letras = 'leitura'
UNION ALL
  SELECT id, 'ama' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'amar' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'arame' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'area' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'areia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'dama' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'dar' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'deia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'dia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'irma' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'madeira' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'maia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'maria' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'medir' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'meia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'mira' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rade' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'raia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rama' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rema' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rim' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'rima' FROM inseridos WHERE letras = 'madeira'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'dar' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'dor' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'dua' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'duro' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'maduro' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'moda' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'muda' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'mudar' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'mudo' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'muro' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'roda' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'rumo' FROM inseridos WHERE letras = 'maduro'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'dar' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'dia' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'dor' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'irma' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'irmao' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'maior' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'marido' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'mira' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'moda' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'radio' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'rim' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'rima' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'roda' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'marido'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cair' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cais' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'caso' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cima' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'cria' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'irma' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'irmao' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'isca' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'macio' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'maco' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'maior' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'marisco' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mica' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mico' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mira' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'raso' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rica' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rico' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rim' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rima' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'risco' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'riso' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'rosa' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'saco' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'sair' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'sim' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'soar' FROM inseridos WHERE letras = 'marisco'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'lema' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'letra' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mal' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'martelo' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mato' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mel' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mela' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'melao' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'meta' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'metro' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'moer' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mola' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mole' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'rela' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'rema' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'remo' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'reto' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'rola' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tela' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tem' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tema' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tom' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'trem' FROM inseridos WHERE letras = 'martelo'
UNION ALL
  SELECT id, 'ala' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'aline' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'alma' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'ama' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'anel' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'anela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'anil' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'anima' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cala' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'calma' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cama' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cana' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'canal' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'canela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'ceia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'celia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cem' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cena' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cima' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'cinema' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'clima' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'lama' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'lanca' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'lei' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'lema' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'lima' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'maca' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'macia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'maia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mal' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mala' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mana' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'manca' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'meia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mel' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'melancia' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mica' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mil' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mila' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'mina' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'nela' FROM inseridos WHERE letras = 'melancia'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'entra' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'irma' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'meia' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'mentira' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'meta' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'mina' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'mira' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'neta' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'rema' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'rim' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'rima' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'teima' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'tem' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'tema' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'time' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'tina' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'trem' FROM inseridos WHERE letras = 'mentira'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'arco' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'caro' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cedo' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cedro' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cem' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'come' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cor' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'cora' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'corda' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'dar' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'doce' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'doer' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'dor' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'dorme' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'maco' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'medo' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'mercado' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'moda' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'moeda' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'moer' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'morde' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'ordem' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'rade' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'reco' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'rema' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'remo' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'roca' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'roda' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'mercado'
UNION ALL
  SELECT id, 'ama' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'anta' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'ata' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'atoa' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'mana' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'manha' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'manho' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'mano' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'manta' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'mata' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'mato' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'montanha' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'nata' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'nota' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'tamanho' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'tom' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'tona' FROM inseridos WHERE letras = 'montanha'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'grao' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mago' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'magro' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mano' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mono' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'moo' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'morango' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'morno' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'namoro' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'nora' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'morango'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'mato' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'mostra' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'ostra' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'raso' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'rosa' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'soar' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'tom' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'tosa' FROM inseridos WHERE letras = 'mostra'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'ave' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'dado' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'dedo' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'deia' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'dia' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'dona' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'nave' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'navio' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'noiva' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'nove' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'novidade' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'onda' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'onde' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'veado' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'vena' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'venda' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'via' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'vida' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'voa' FROM inseridos WHERE letras = 'novidade'
UNION ALL
  SELECT id, 'ama' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'amiga' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'apega' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'asa' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'ema' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'gaia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'gema' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'magia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'maia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'mapa' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'meia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'meiga' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'mes' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'mesa' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'paga' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'pai' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'paisagem' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'pega' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'pesa' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'pia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'pisa' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'saia' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'sei' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'sim' FROM inseridos WHERE letras = 'paisagem'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pai' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pao' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'par' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pare' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'parte' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pato' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'peito' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pera' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pia' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pira' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pito' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'poa' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'poeira' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'poeta' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pora' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'porta' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'porteira' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'pote' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'prato' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'preto' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'proa' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'raro' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'reto' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rir' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rito' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'terra' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tio' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tipo' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tirar' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tiro' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'topa' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'torre' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tripa' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'tropa' FROM inseridos WHERE letras = 'porteira'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pai' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pao' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'par' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pia' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pira' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pisa' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'piso' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'poa' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pora' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'pos' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'prisao' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'proa' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'raso' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'riso' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'rosa' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'sair' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'sapo' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'soar' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'sopa' FROM inseridos WHERE letras = 'prisao'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'dar' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'dia' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'dor' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'pai' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'pao' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'par' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'pia' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'pira' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'poa' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'poda' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'pora' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'proa' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'radio' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'rapido' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'roda' FROM inseridos WHERE letras = 'rapido'
UNION ALL
  SELECT id, 'ave' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'erva' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'esta' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'iate' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'rei' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'reia' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'reta' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'revista' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'sair' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'sei' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'seta' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'teia' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'tias' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'trave' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'tres' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'ver' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'vera' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'vestir' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'via' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'vira' FROM inseridos WHERE letras = 'revista'
UNION ALL
  SELECT id, 'cais' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'ceia' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cena' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'ceu' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'ceua' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cha' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cheia' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cisne' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cua' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cuia' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'cunha' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'deia' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'deus' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'dia' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'dica' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'dua' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'duas' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'duna' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'isca' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'nasce' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'nua' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'nuca' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'nus' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'sanduiche' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'saude' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'seca' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'seda' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'sei' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'sena' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'senha' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'sua' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'unha' FROM inseridos WHERE letras = 'sanduiche'
UNION ALL
  SELECT id, 'amor' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'boa' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'bom' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'bota' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'mao' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'mar' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'mato' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'moa' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'mora' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'obra' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'rabo' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'ramo' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'roma' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'tambor' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'tom' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'tromba' FROM inseridos WHERE letras = 'tambor'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'cal' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'caldo' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'calo' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'cao' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'cedo' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'cela' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'cola' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'doa' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'doce' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'eco' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'oca' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'taco' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'talco' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'teca' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'teclado' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'tela' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'toca' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'toda' FROM inseridos WHERE letras = 'teclado'
UNION ALL
  SELECT id, 'aba' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'ala' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'ata' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'atoa' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'bala' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'bar' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'boa' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'bola' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'bolha' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'bota' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'hora' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'horta' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'lata' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'obra' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rabo' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rala' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rola' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rolha' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'tala' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'tara' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'toalha' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'trabalho' FROM inseridos WHERE letras = 'trabalho'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'aluno' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'anil' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'auto' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'galo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gato' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gira' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'giro' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gol' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gola' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gota' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'grao' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'grau' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'grilo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'grito' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'gruta' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'guia' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'guri' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'igual' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ioga' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lago' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'largo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'latir' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'liga' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ligar' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lira' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lona' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lua' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'luar' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lugar' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'luta' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'lutar' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'nora' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'nota' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'nua' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rito' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rola' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'ruga' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tina' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tio' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tiro' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'toga' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tona' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'trago' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'triangulo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'trigo' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tua' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'tuna' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'uniao' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'unir' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'urna' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'urtiga' FROM inseridos WHERE letras = 'triangulo'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'asa' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'assa' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'avoa' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'raso' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'rosa' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'rua' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'ruas' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'soar' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'sou' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'sua' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'suor' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'urso' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'usar' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'uva' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'vara' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'vaso' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'vassoura' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'voa' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'voar' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'vou' FROM inseridos WHERE letras = 'vassoura'
UNION ALL
  SELECT id, 'aro' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'ira' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'iria' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'ora' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'raio' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'rato' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'ria' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'rio' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'rito' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'rota' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tia' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tio' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tira' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tiro' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'tora' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'vario' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'via' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'vira' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'vitoria' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'voa' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'voar' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'vota' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'votar' FROM inseridos WHERE letras = 'vitoria'
UNION ALL
  SELECT id, 'alto' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'anel' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'ano' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'ave' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'ela' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'elo' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'entao' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'lave' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'lavo' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'leao' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'lento' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'leoa' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'leva' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'levo' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'lona' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'nao' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'nave' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'nela' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'neta' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'neto' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'nota' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'nove' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'talo' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'tao' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'tela' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'tona' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'tonel' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'vale' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'vela' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'velo' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'vena' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'vento' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'voa' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'volante' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'volta' FROM inseridos WHERE letras = 'volante'
UNION ALL
  SELECT id, 'vota' FROM inseridos WHERE letras = 'volante';

-- Troca-Letra: palavras iniciais (24)
TRUNCATE troca_letra_cadeias;
INSERT INTO troca_letra_cadeias (palavra_inicial, tamanho_alvo) VALUES
  ('bala', 4),
  ('caca', 4),
  ('cala', 4),
  ('cama', 4),
  ('cana', 4),
  ('capa', 4),
  ('cara', 4),
  ('cela', 4),
  ('faca', 4),
  ('fala', 4),
  ('gala', 4),
  ('maca', 4),
  ('mala', 4),
  ('mela', 4),
  ('pala', 4),
  ('para', 4),
  ('raca', 4),
  ('rala', 4),
  ('rela', 4),
  ('rola', 4),
  ('sela', 4),
  ('tala', 4),
  ('tora', 4),
  ('vala', 4);

-- Troca-Letra: grafo de vizinhanca (3754 arestas direcionadas)
TRUNCATE troca_letra_vizinhancas;
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('aba', 'ala'),
  ('aba', 'ama'),
  ('aba', 'asa'),
  ('aba', 'ata'),
  ('abaca', 'abafa'),
  ('abaca', 'abala'),
  ('abaca', 'abana'),
  ('abaca', 'ataca'),
  ('abafa', 'abaca'),
  ('abafa', 'abala'),
  ('abafa', 'abana'),
  ('abala', 'abaca'),
  ('abala', 'abafa'),
  ('abala', 'abana'),
  ('abana', 'abaca'),
  ('abana', 'abafa'),
  ('abana', 'abala'),
  ('acao', 'acho'),
  ('acha', 'acho'),
  ('acho', 'acao'),
  ('acho', 'acha'),
  ('acho', 'echo'),
  ('adaga', 'adega'),
  ('adaga', 'afaga'),
  ('adaga', 'apaga'),
  ('adega', 'adaga'),
  ('adega', 'apega'),
  ('afaga', 'adaga'),
  ('afaga', 'apaga'),
  ('afina', 'afita'),
  ('afita', 'afina'),
  ('afita', 'agita'),
  ('afita', 'apita'),
  ('agita', 'afita'),
  ('agita', 'apita'),
  ('agora', 'amora'),
  ('aguda', 'ajuda'),
  ('ajuda', 'aguda'),
  ('ala', 'aba'),
  ('ala', 'ama');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('ala', 'asa'),
  ('ala', 'ata'),
  ('ala', 'ela'),
  ('alada', 'alado'),
  ('alada', 'alama'),
  ('alada', 'amada'),
  ('alado', 'alada'),
  ('alado', 'amado'),
  ('alama', 'alada'),
  ('alfa', 'alga'),
  ('alfa', 'alma'),
  ('alga', 'alfa'),
  ('alga', 'alma'),
  ('alma', 'alfa'),
  ('alma', 'alga'),
  ('alto', 'auto'),
  ('ama', 'aba'),
  ('ama', 'ala'),
  ('ama', 'asa'),
  ('ama', 'ata'),
  ('ama', 'ema'),
  ('amada', 'alada'),
  ('amada', 'amado'),
  ('amada', 'amara'),
  ('amado', 'alado'),
  ('amado', 'amada'),
  ('amar', 'amor'),
  ('amar', 'arar'),
  ('amara', 'amada'),
  ('amara', 'amora'),
  ('amara', 'apara'),
  ('amara', 'arara'),
  ('amiga', 'amigo'),
  ('amigo', 'amiga'),
  ('amor', 'amar'),
  ('amora', 'agora'),
  ('amora', 'amara'),
  ('ampla', 'amplo'),
  ('amplo', 'ampla'),
  ('anel', 'anil');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('anil', 'anel'),
  ('anja', 'anjo'),
  ('anja', 'anta'),
  ('anjo', 'anja'),
  ('ano', 'aro'),
  ('anta', 'anja'),
  ('apaga', 'adaga'),
  ('apaga', 'afaga'),
  ('apaga', 'apara'),
  ('apaga', 'apega'),
  ('apara', 'amara'),
  ('apara', 'apaga'),
  ('apara', 'arara'),
  ('apega', 'adega'),
  ('apega', 'apaga'),
  ('apita', 'afita'),
  ('apita', 'agita'),
  ('aquela', 'aquele'),
  ('aquele', 'aquela'),
  ('ar', 'as'),
  ('arar', 'amar'),
  ('arara', 'amara'),
  ('arara', 'apara'),
  ('areia', 'arena'),
  ('areia', 'aveia'),
  ('arena', 'areia'),
  ('aro', 'ano'),
  ('as', 'ar'),
  ('as', 'os'),
  ('asa', 'aba'),
  ('asa', 'ala'),
  ('asa', 'ama'),
  ('asa', 'ata'),
  ('ata', 'aba'),
  ('ata', 'ala'),
  ('ata', 'ama'),
  ('ata', 'asa'),
  ('ataca', 'abaca'),
  ('atoa', 'avoa'),
  ('aula', 'mula');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('aula', 'pula'),
  ('auto', 'alto'),
  ('aveia', 'areia'),
  ('aviao', 'aviso'),
  ('avisa', 'aviso'),
  ('aviso', 'aviao'),
  ('aviso', 'avisa'),
  ('avoa', 'atoa'),
  ('azeda', 'azedo'),
  ('azedo', 'azeda'),
  ('baba', 'bala'),
  ('baba', 'bana'),
  ('babar', 'gabar'),
  ('bacia', 'macia'),
  ('baila', 'baile'),
  ('baila', 'baixa'),
  ('baile', 'baila'),
  ('baixa', 'baila'),
  ('baixa', 'baixo'),
  ('baixa', 'caixa'),
  ('baixa', 'faixa'),
  ('baixo', 'baixa'),
  ('bala', 'baba'),
  ('bala', 'bana'),
  ('bala', 'bela'),
  ('bala', 'bola'),
  ('bala', 'cala'),
  ('bala', 'fala'),
  ('bala', 'gala'),
  ('bala', 'mala'),
  ('bala', 'pala'),
  ('bala', 'rala'),
  ('bala', 'sala'),
  ('bala', 'tala'),
  ('bala', 'vala'),
  ('bamba', 'barba'),
  ('bamba', 'bomba'),
  ('bana', 'baba'),
  ('bana', 'bala'),
  ('bana', 'bano');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('bana', 'cana'),
  ('bana', 'gana'),
  ('bana', 'mana'),
  ('banca', 'banco'),
  ('banca', 'banda'),
  ('banca', 'banha'),
  ('banca', 'barca'),
  ('banca', 'benca'),
  ('banca', 'danca'),
  ('banca', 'lanca'),
  ('banca', 'manca'),
  ('banco', 'banca'),
  ('banco', 'bando'),
  ('banco', 'banho'),
  ('banco', 'barco'),
  ('banda', 'banca'),
  ('banda', 'bando'),
  ('banda', 'banha'),
  ('banda', 'manda'),
  ('bando', 'banco'),
  ('bando', 'banda'),
  ('bando', 'banho'),
  ('banha', 'banca'),
  ('banha', 'banda'),
  ('banha', 'banho'),
  ('banha', 'manha'),
  ('banho', 'banco'),
  ('banho', 'bando'),
  ('banho', 'banha'),
  ('banho', 'manho'),
  ('bano', 'bana'),
  ('bano', 'mano'),
  ('bano', 'pano'),
  ('bar', 'dar'),
  ('bar', 'mar'),
  ('bar', 'par'),
  ('barba', 'bamba'),
  ('barba', 'barca'),
  ('barba', 'barra'),
  ('barca', 'banca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('barca', 'barba'),
  ('barca', 'barco'),
  ('barca', 'barra'),
  ('barca', 'garca'),
  ('barca', 'marca'),
  ('barco', 'banco'),
  ('barco', 'barca'),
  ('barra', 'barba'),
  ('barra', 'barca'),
  ('barra', 'jarra'),
  ('basta', 'besta'),
  ('basta', 'casta'),
  ('basta', 'pasta'),
  ('bate', 'bote'),
  ('bate', 'iate'),
  ('bea', 'bia'),
  ('bea', 'boa'),
  ('beira', 'feira'),
  ('bela', 'bala'),
  ('bela', 'belo'),
  ('bela', 'beta'),
  ('bela', 'bola'),
  ('bela', 'cela'),
  ('bela', 'gela'),
  ('bela', 'mela'),
  ('bela', 'nela'),
  ('bela', 'rela'),
  ('bela', 'sela'),
  ('bela', 'tela'),
  ('bela', 'vela'),
  ('belo', 'bela'),
  ('belo', 'bolo'),
  ('belo', 'gelo'),
  ('belo', 'selo'),
  ('belo', 'velo'),
  ('benca', 'banca'),
  ('benca', 'penca'),
  ('besta', 'basta'),
  ('besta', 'cesta'),
  ('besta', 'festa');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('beta', 'bela'),
  ('beta', 'bita'),
  ('beta', 'bota'),
  ('beta', 'meta'),
  ('beta', 'neta'),
  ('beta', 'reta'),
  ('beta', 'seta'),
  ('bia', 'bea'),
  ('bia', 'boa'),
  ('bia', 'dia'),
  ('bia', 'jia'),
  ('bia', 'pia'),
  ('bia', 'ria'),
  ('bia', 'tia'),
  ('bia', 'via'),
  ('bica', 'bico'),
  ('bica', 'bita'),
  ('bica', 'boca'),
  ('bica', 'dica'),
  ('bica', 'fica'),
  ('bica', 'mica'),
  ('bica', 'pica'),
  ('bica', 'rica'),
  ('bico', 'bica'),
  ('bico', 'mico'),
  ('bico', 'pico'),
  ('bico', 'rico'),
  ('bingo', 'pingo'),
  ('bita', 'beta'),
  ('bita', 'bica'),
  ('bita', 'bota'),
  ('bita', 'dita'),
  ('bita', 'fita'),
  ('bloco', 'floco'),
  ('boa', 'bea'),
  ('boa', 'bia'),
  ('boa', 'boi'),
  ('boa', 'bom'),
  ('boa', 'doa'),
  ('boa', 'moa');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('boa', 'poa'),
  ('boa', 'voa'),
  ('bobo', 'bolo'),
  ('bobo', 'lobo'),
  ('boca', 'bica'),
  ('boca', 'bola'),
  ('boca', 'bota'),
  ('boca', 'foca'),
  ('boca', 'roca'),
  ('boca', 'toca'),
  ('bode', 'bote'),
  ('boi', 'boa'),
  ('boi', 'bom'),
  ('bola', 'bala'),
  ('bola', 'bela'),
  ('bola', 'boca'),
  ('bola', 'bolo'),
  ('bola', 'bota'),
  ('bola', 'cola'),
  ('bola', 'gola'),
  ('bola', 'mola'),
  ('bola', 'rola'),
  ('bola', 'sola'),
  ('bolha', 'folha'),
  ('bolha', 'rolha'),
  ('bolo', 'belo'),
  ('bolo', 'bobo'),
  ('bolo', 'bola'),
  ('bolo', 'colo'),
  ('bolo', 'rolo'),
  ('bom', 'boa'),
  ('bom', 'boi'),
  ('bom', 'tom'),
  ('bomba', 'bamba'),
  ('boneca', 'boneco'),
  ('boneco', 'boneca'),
  ('borda', 'boroa'),
  ('borda', 'corda'),
  ('boroa', 'borda'),
  ('boroa', 'coroa');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('bota', 'beta'),
  ('bota', 'bita'),
  ('bota', 'boca'),
  ('bota', 'bola'),
  ('bota', 'bote'),
  ('bota', 'gota'),
  ('bota', 'nota'),
  ('bota', 'rota'),
  ('bota', 'vota'),
  ('bote', 'bate'),
  ('bote', 'bode'),
  ('bote', 'bota'),
  ('bote', 'pote'),
  ('braco', 'bravo'),
  ('braco', 'fraco'),
  ('brasa', 'brisa'),
  ('bravo', 'braco'),
  ('breve', 'greve'),
  ('brisa', 'brasa'),
  ('brisa', 'brita'),
  ('brita', 'brisa'),
  ('broca', 'troca'),
  ('bruxa', 'bruxo'),
  ('bruxo', 'bruxa'),
  ('cabe', 'cabo'),
  ('cabe', 'cafe'),
  ('caber', 'saber'),
  ('cabo', 'cabe'),
  ('cabo', 'calo'),
  ('cabo', 'caro'),
  ('cabo', 'caso'),
  ('cabo', 'cubo'),
  ('cabo', 'nabo'),
  ('cabo', 'rabo'),
  ('cabra', 'cobra'),
  ('caca', 'cada'),
  ('caca', 'caga'),
  ('caca', 'cala'),
  ('caca', 'cama'),
  ('caca', 'cana');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('caca', 'capa'),
  ('caca', 'cara'),
  ('caca', 'casa'),
  ('caca', 'cava'),
  ('caca', 'faca'),
  ('caca', 'jaca'),
  ('caca', 'maca'),
  ('caca', 'raca'),
  ('caca', 'saca'),
  ('caca', 'taca'),
  ('caca', 'vaca'),
  ('cacao', 'cacho'),
  ('cacao', 'cacto'),
  ('cacho', 'cacao'),
  ('cacho', 'cacto'),
  ('cacho', 'tacho'),
  ('cacto', 'cacao'),
  ('cacto', 'cacho'),
  ('cacto', 'canto'),
  ('cada', 'caca'),
  ('cada', 'caga'),
  ('cada', 'cala'),
  ('cada', 'cama'),
  ('cada', 'cana'),
  ('cada', 'capa'),
  ('cada', 'cara'),
  ('cada', 'casa'),
  ('cada', 'cava'),
  ('cada', 'fada'),
  ('cada', 'lada'),
  ('cada', 'nada'),
  ('cadeia', 'cadela'),
  ('cadela', 'cadeia'),
  ('cadela', 'canela'),
  ('cafe', 'cabe'),
  ('caga', 'caca'),
  ('caga', 'cada'),
  ('caga', 'cala'),
  ('caga', 'cama'),
  ('caga', 'cana');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('caga', 'capa'),
  ('caga', 'cara'),
  ('caga', 'casa'),
  ('caga', 'cava'),
  ('caga', 'paga'),
  ('caga', 'vaga'),
  ('cair', 'cais'),
  ('cair', 'sair'),
  ('cais', 'cair'),
  ('caixa', 'baixa'),
  ('caixa', 'faixa'),
  ('cal', 'cao'),
  ('cal', 'mal'),
  ('cal', 'sal'),
  ('cala', 'bala'),
  ('cala', 'caca'),
  ('cala', 'cada'),
  ('cala', 'caga'),
  ('cala', 'calo'),
  ('cala', 'cama'),
  ('cala', 'cana'),
  ('cala', 'capa'),
  ('cala', 'cara'),
  ('cala', 'casa'),
  ('cala', 'cava'),
  ('cala', 'cela'),
  ('cala', 'cola'),
  ('cala', 'fala'),
  ('cala', 'gala'),
  ('cala', 'mala'),
  ('cala', 'pala'),
  ('cala', 'rala'),
  ('cala', 'sala'),
  ('cala', 'tala'),
  ('cala', 'vala'),
  ('calar', 'calor'),
  ('calar', 'catar'),
  ('calar', 'cavar'),
  ('calar', 'colar'),
  ('calar', 'falar');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('calar', 'ralar'),
  ('caldo', 'calmo'),
  ('calma', 'calmo'),
  ('calma', 'palma'),
  ('calmo', 'caldo'),
  ('calmo', 'calma'),
  ('calo', 'cabo'),
  ('calo', 'cala'),
  ('calo', 'caro'),
  ('calo', 'caso'),
  ('calo', 'colo'),
  ('calo', 'galo'),
  ('calo', 'talo'),
  ('calor', 'calar'),
  ('calor', 'calos'),
  ('calor', 'valor'),
  ('calos', 'calor'),
  ('cama', 'caca'),
  ('cama', 'cada'),
  ('cama', 'caga'),
  ('cama', 'cala'),
  ('cama', 'cana'),
  ('cama', 'capa'),
  ('cama', 'cara'),
  ('cama', 'casa'),
  ('cama', 'cava'),
  ('cama', 'cima'),
  ('cama', 'dama'),
  ('cama', 'fama'),
  ('cama', 'lama'),
  ('cama', 'rama'),
  ('cana', 'bana'),
  ('cana', 'caca'),
  ('cana', 'cada'),
  ('cana', 'caga'),
  ('cana', 'cala'),
  ('cana', 'cama'),
  ('cana', 'capa'),
  ('cana', 'cara'),
  ('cana', 'casa');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('cana', 'cava'),
  ('cana', 'cena'),
  ('cana', 'gana'),
  ('cana', 'mana'),
  ('canela', 'cadela'),
  ('canela', 'caneta'),
  ('canela', 'janela'),
  ('canela', 'panela'),
  ('caneta', 'canela'),
  ('canga', 'cansa'),
  ('canga', 'canta'),
  ('canga', 'carga'),
  ('canga', 'manga'),
  ('cansa', 'canga'),
  ('cansa', 'canta'),
  ('canta', 'canga'),
  ('canta', 'cansa'),
  ('canta', 'canto'),
  ('canta', 'carta'),
  ('canta', 'casta'),
  ('canta', 'cinta'),
  ('canta', 'conta'),
  ('canta', 'manta'),
  ('canto', 'cacto'),
  ('canto', 'canta'),
  ('canto', 'cinto'),
  ('canto', 'conto'),
  ('canto', 'santo'),
  ('cao', 'cal'),
  ('cao', 'mao'),
  ('cao', 'nao'),
  ('cao', 'pao'),
  ('cao', 'tao'),
  ('capa', 'caca'),
  ('capa', 'cada'),
  ('capa', 'caga'),
  ('capa', 'cala'),
  ('capa', 'cama'),
  ('capa', 'cana'),
  ('capa', 'cara');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('capa', 'casa'),
  ('capa', 'cava'),
  ('capa', 'copa'),
  ('capa', 'mapa'),
  ('capa', 'papa'),
  ('capa', 'rapa'),
  ('capa', 'tapa'),
  ('cara', 'caca'),
  ('cara', 'cada'),
  ('cara', 'caga'),
  ('cara', 'cala'),
  ('cara', 'cama'),
  ('cara', 'cana'),
  ('cara', 'capa'),
  ('cara', 'caro'),
  ('cara', 'casa'),
  ('cara', 'cava'),
  ('cara', 'cora'),
  ('cara', 'cura'),
  ('cara', 'para'),
  ('cara', 'rara'),
  ('cara', 'tara'),
  ('cara', 'vara'),
  ('carga', 'canga'),
  ('carga', 'carta'),
  ('caro', 'cabo'),
  ('caro', 'calo'),
  ('caro', 'cara'),
  ('caro', 'caso'),
  ('caro', 'raro'),
  ('carro', 'jarro'),
  ('carta', 'canta'),
  ('carta', 'carga'),
  ('carta', 'casta'),
  ('casa', 'caca'),
  ('casa', 'cada'),
  ('casa', 'caga'),
  ('casa', 'cala'),
  ('casa', 'cama'),
  ('casa', 'cana');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('casa', 'capa'),
  ('casa', 'cara'),
  ('casa', 'caso'),
  ('casa', 'cava'),
  ('casca', 'casco'),
  ('casca', 'casta'),
  ('casca', 'lasca'),
  ('casco', 'casca'),
  ('caso', 'cabo'),
  ('caso', 'calo'),
  ('caso', 'caro'),
  ('caso', 'casa'),
  ('caso', 'raso'),
  ('caso', 'vaso'),
  ('casta', 'basta'),
  ('casta', 'canta'),
  ('casta', 'carta'),
  ('casta', 'casca'),
  ('casta', 'cesta'),
  ('casta', 'costa'),
  ('casta', 'custa'),
  ('casta', 'pasta'),
  ('catar', 'calar'),
  ('catar', 'cavar'),
  ('cava', 'caca'),
  ('cava', 'cada'),
  ('cava', 'caga'),
  ('cava', 'cala'),
  ('cava', 'cama'),
  ('cava', 'cana'),
  ('cava', 'capa'),
  ('cava', 'cara'),
  ('cava', 'casa'),
  ('cava', 'cova'),
  ('cava', 'fava'),
  ('cava', 'pava'),
  ('cavar', 'calar'),
  ('cavar', 'catar'),
  ('cavar', 'lavar'),
  ('cedo', 'cego');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('cedo', 'dedo'),
  ('cedo', 'medo'),
  ('cegar', 'pegar'),
  ('cegar', 'regar'),
  ('cego', 'cedo'),
  ('cego', 'rego'),
  ('ceia', 'cela'),
  ('ceia', 'cena'),
  ('ceia', 'ceua'),
  ('ceia', 'cria'),
  ('ceia', 'cuia'),
  ('ceia', 'deia'),
  ('ceia', 'feia'),
  ('ceia', 'meia'),
  ('ceia', 'reia'),
  ('ceia', 'teia'),
  ('cela', 'bela'),
  ('cela', 'cala'),
  ('cela', 'ceia'),
  ('cela', 'cena'),
  ('cela', 'ceua'),
  ('cela', 'cola'),
  ('cela', 'gela'),
  ('cela', 'mela'),
  ('cela', 'nela'),
  ('cela', 'rela'),
  ('cela', 'sela'),
  ('cela', 'tela'),
  ('cela', 'vela'),
  ('cem', 'ceu'),
  ('cem', 'tem'),
  ('cena', 'cana'),
  ('cena', 'ceia'),
  ('cena', 'cela'),
  ('cena', 'ceua'),
  ('cena', 'pena'),
  ('cena', 'sena'),
  ('cena', 'vena'),
  ('centro', 'dentro'),
  ('certo', 'cesto');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('certo', 'curto'),
  ('cesta', 'besta'),
  ('cesta', 'casta'),
  ('cesta', 'cesto'),
  ('cesta', 'costa'),
  ('cesta', 'custa'),
  ('cesta', 'festa'),
  ('cesto', 'certo'),
  ('cesto', 'cesta'),
  ('ceu', 'cem'),
  ('ceu', 'cru'),
  ('ceu', 'meu'),
  ('ceu', 'teu'),
  ('ceua', 'ceia'),
  ('ceua', 'cela'),
  ('ceua', 'cena'),
  ('ceua', 'crua'),
  ('cha', 'cua'),
  ('cheia', 'cheio'),
  ('cheio', 'cheia'),
  ('ci', 'fi'),
  ('ci', 'li'),
  ('cima', 'cama'),
  ('cima', 'lima'),
  ('cima', 'rima'),
  ('cinco', 'cinto'),
  ('cinco', 'circo'),
  ('cinco', 'zinco'),
  ('cinta', 'canta'),
  ('cinta', 'cinto'),
  ('cinta', 'cinza'),
  ('cinta', 'conta'),
  ('cinta', 'pinta'),
  ('cinta', 'tinta'),
  ('cinto', 'canto'),
  ('cinto', 'cinco'),
  ('cinto', 'cinta'),
  ('cinto', 'conto'),
  ('cinto', 'pinto'),
  ('cinza', 'cinta');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('circo', 'cinco'),
  ('clara', 'claro'),
  ('claro', 'clara'),
  ('cobra', 'cabra'),
  ('cobra', 'cobre'),
  ('cobra', 'dobra'),
  ('cobra', 'sobra'),
  ('cobre', 'cobra'),
  ('cobre', 'cofre'),
  ('cobre', 'corre'),
  ('cobre', 'nobre'),
  ('cobre', 'pobre'),
  ('coco', 'colo'),
  ('coco', 'como'),
  ('coco', 'copo'),
  ('coco', 'poco'),
  ('coco', 'toco'),
  ('coelho', 'joelho'),
  ('cofre', 'cobre'),
  ('cofre', 'corre'),
  ('cola', 'bola'),
  ('cola', 'cala'),
  ('cola', 'cela'),
  ('cola', 'colo'),
  ('cola', 'copa'),
  ('cola', 'cora'),
  ('cola', 'cova'),
  ('cola', 'coxa'),
  ('cola', 'gola'),
  ('cola', 'mola'),
  ('cola', 'rola'),
  ('cola', 'sola'),
  ('colar', 'calar'),
  ('colo', 'bolo'),
  ('colo', 'calo'),
  ('colo', 'coco'),
  ('colo', 'cola'),
  ('colo', 'como'),
  ('colo', 'copo'),
  ('colo', 'rolo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('come', 'como'),
  ('come', 'cume'),
  ('come', 'fome'),
  ('come', 'nome'),
  ('como', 'coco'),
  ('como', 'colo'),
  ('como', 'come'),
  ('como', 'copo'),
  ('como', 'pomo'),
  ('conta', 'canta'),
  ('conta', 'cinta'),
  ('conta', 'conto'),
  ('conta', 'costa'),
  ('conto', 'canto'),
  ('conto', 'cinto'),
  ('conto', 'conta'),
  ('conto', 'ponto'),
  ('copa', 'capa'),
  ('copa', 'cola'),
  ('copa', 'copo'),
  ('copa', 'cora'),
  ('copa', 'cova'),
  ('copa', 'coxa'),
  ('copa', 'popa'),
  ('copa', 'sopa'),
  ('copa', 'topa'),
  ('copo', 'coco'),
  ('copo', 'colo'),
  ('copo', 'como'),
  ('copo', 'copa'),
  ('copo', 'topo'),
  ('cor', 'dor'),
  ('cora', 'cara'),
  ('cora', 'cola'),
  ('cora', 'copa'),
  ('cora', 'cova'),
  ('cora', 'coxa'),
  ('cora', 'cura'),
  ('cora', 'fora'),
  ('cora', 'hora');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('cora', 'mora'),
  ('cora', 'nora'),
  ('cora', 'pora'),
  ('cora', 'tora'),
  ('corda', 'borda'),
  ('corda', 'coroa'),
  ('coroa', 'boroa'),
  ('coroa', 'corda'),
  ('corre', 'cobre'),
  ('corre', 'cofre'),
  ('corre', 'corte'),
  ('corre', 'torre'),
  ('corte', 'corre'),
  ('corte', 'forte'),
  ('corte', 'norte'),
  ('corte', 'sorte'),
  ('costa', 'casta'),
  ('costa', 'cesta'),
  ('costa', 'conta'),
  ('costa', 'custa'),
  ('costa', 'gosta'),
  ('cova', 'cava'),
  ('cova', 'cola'),
  ('cova', 'copa'),
  ('cova', 'cora'),
  ('cova', 'coxa'),
  ('coxa', 'cola'),
  ('coxa', 'copa'),
  ('coxa', 'cora'),
  ('coxa', 'cova'),
  ('coxa', 'roxa'),
  ('crente', 'frente'),
  ('cria', 'ceia'),
  ('cria', 'crua'),
  ('cria', 'cuia'),
  ('cria', 'iria'),
  ('cru', 'ceu'),
  ('crua', 'ceua'),
  ('crua', 'cria'),
  ('crua', 'crue');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('crue', 'crua'),
  ('cua', 'cha'),
  ('cua', 'dua'),
  ('cua', 'lua'),
  ('cua', 'nua'),
  ('cua', 'pua'),
  ('cua', 'rua'),
  ('cua', 'sua'),
  ('cua', 'tua'),
  ('cuba', 'cubo'),
  ('cuba', 'cuia'),
  ('cuba', 'cura'),
  ('cuba', 'fuba'),
  ('cuba', 'juba'),
  ('cuba', 'tuba'),
  ('cubo', 'cabo'),
  ('cubo', 'cuba'),
  ('cubo', 'tubo'),
  ('cuia', 'ceia'),
  ('cuia', 'cria'),
  ('cuia', 'cuba'),
  ('cuia', 'cura'),
  ('cuia', 'guia'),
  ('cume', 'come'),
  ('cura', 'cara'),
  ('cura', 'cora'),
  ('cura', 'cuba'),
  ('cura', 'cuia'),
  ('cura', 'pura'),
  ('curto', 'certo'),
  ('custa', 'casta'),
  ('custa', 'cesta'),
  ('custa', 'costa'),
  ('dado', 'dedo'),
  ('dado', 'gado'),
  ('dama', 'cama'),
  ('dama', 'data'),
  ('dama', 'fama'),
  ('dama', 'lama'),
  ('dama', 'rama');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('danca', 'banca'),
  ('danca', 'lanca'),
  ('danca', 'manca'),
  ('dar', 'bar'),
  ('dar', 'dor'),
  ('dar', 'mar'),
  ('dar', 'par'),
  ('data', 'dama'),
  ('data', 'dita'),
  ('data', 'lata'),
  ('data', 'mata'),
  ('data', 'nata'),
  ('data', 'pata'),
  ('de', 'do'),
  ('de', 'fe'),
  ('de', 'le'),
  ('de', 'me'),
  ('de', 'pe'),
  ('de', 're'),
  ('de', 'se'),
  ('de', 'te'),
  ('dede', 'dedo'),
  ('dede', 'pede'),
  ('dede', 'rede'),
  ('dede', 'sede'),
  ('dedo', 'cedo'),
  ('dedo', 'dado'),
  ('dedo', 'dede'),
  ('dedo', 'medo'),
  ('deia', 'ceia'),
  ('deia', 'feia'),
  ('deia', 'meia'),
  ('deia', 'reia'),
  ('deia', 'teia'),
  ('deita', 'deixa'),
  ('deixa', 'deita'),
  ('dente', 'gente'),
  ('dente', 'lente'),
  ('dente', 'pente'),
  ('dente', 'rente');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('dentro', 'centro'),
  ('dia', 'bia'),
  ('dia', 'doa'),
  ('dia', 'dua'),
  ('dia', 'jia'),
  ('dia', 'pia'),
  ('dia', 'ria'),
  ('dia', 'tia'),
  ('dia', 'via'),
  ('dica', 'bica'),
  ('dica', 'dita'),
  ('dica', 'fica'),
  ('dica', 'mica'),
  ('dica', 'pica'),
  ('dica', 'rica'),
  ('disco', 'risco'),
  ('dita', 'bita'),
  ('dita', 'data'),
  ('dita', 'dica'),
  ('dita', 'dito'),
  ('dita', 'fita'),
  ('dito', 'dita'),
  ('dito', 'oito'),
  ('dito', 'pito'),
  ('dito', 'rito'),
  ('do', 'de'),
  ('do', 'lo'),
  ('do', 'no'),
  ('do', 'so'),
  ('doa', 'boa'),
  ('doa', 'dia'),
  ('doa', 'dor'),
  ('doa', 'dua'),
  ('doa', 'moa'),
  ('doa', 'poa'),
  ('doa', 'voa'),
  ('doado', 'doido'),
  ('dobra', 'cobra'),
  ('dobra', 'sobra'),
  ('doce', 'dose');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('doce', 'doze'),
  ('doce', 'voce'),
  ('doer', 'moer'),
  ('doido', 'doado'),
  ('dona', 'dono'),
  ('dona', 'duna'),
  ('dona', 'lona'),
  ('dona', 'tona'),
  ('dona', 'zona'),
  ('dono', 'dona'),
  ('dono', 'mono'),
  ('dono', 'sono'),
  ('dono', 'tono'),
  ('dor', 'cor'),
  ('dor', 'dar'),
  ('dor', 'doa'),
  ('dose', 'doce'),
  ('dose', 'doze'),
  ('dose', 'pose'),
  ('doze', 'doce'),
  ('doze', 'dose'),
  ('dua', 'cua'),
  ('dua', 'dia'),
  ('dua', 'doa'),
  ('dua', 'lua'),
  ('dua', 'nua'),
  ('dua', 'pua'),
  ('dua', 'rua'),
  ('dua', 'sua'),
  ('dua', 'tua'),
  ('duas', 'ruas'),
  ('duna', 'dona'),
  ('duna', 'tuna'),
  ('duro', 'furo'),
  ('duro', 'juro'),
  ('duro', 'muro'),
  ('duro', 'ouro'),
  ('duro', 'puro'),
  ('echo', 'acho'),
  ('eco', 'elo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('eixo', 'lixo'),
  ('ela', 'ala'),
  ('ela', 'ele'),
  ('ela', 'elo'),
  ('ela', 'ema'),
  ('elas', 'eles'),
  ('ele', 'ela'),
  ('ele', 'elo'),
  ('eles', 'elas'),
  ('elo', 'eco'),
  ('elo', 'ela'),
  ('elo', 'ele'),
  ('ema', 'ama'),
  ('ema', 'ela'),
  ('entra', 'extra'),
  ('escada', 'espada'),
  ('escola', 'escova'),
  ('escova', 'escola'),
  ('espada', 'escada'),
  ('esposa', 'esposo'),
  ('esposo', 'esposa'),
  ('esta', 'este'),
  ('este', 'esta'),
  ('eu', 'lu'),
  ('extra', 'entra'),
  ('faca', 'caca'),
  ('faca', 'fada'),
  ('faca', 'fala'),
  ('faca', 'fama'),
  ('faca', 'fava'),
  ('faca', 'fica'),
  ('faca', 'foca'),
  ('faca', 'jaca'),
  ('faca', 'maca'),
  ('faca', 'raca'),
  ('faca', 'saca'),
  ('faca', 'taca'),
  ('faca', 'vaca'),
  ('fada', 'cada'),
  ('fada', 'faca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('fada', 'fala'),
  ('fada', 'fama'),
  ('fada', 'fava'),
  ('fada', 'lada'),
  ('fada', 'nada'),
  ('faixa', 'baixa'),
  ('faixa', 'caixa'),
  ('fala', 'bala'),
  ('fala', 'cala'),
  ('fala', 'faca'),
  ('fala', 'fada'),
  ('fala', 'fama'),
  ('fala', 'fava'),
  ('fala', 'fila'),
  ('fala', 'gala'),
  ('fala', 'mala'),
  ('fala', 'pala'),
  ('fala', 'rala'),
  ('fala', 'sala'),
  ('fala', 'tala'),
  ('fala', 'vala'),
  ('falar', 'calar'),
  ('falar', 'ralar'),
  ('falha', 'filha'),
  ('falha', 'folha'),
  ('falha', 'malha'),
  ('falha', 'palha'),
  ('fama', 'cama'),
  ('fama', 'dama'),
  ('fama', 'faca'),
  ('fama', 'fada'),
  ('fama', 'fala'),
  ('fama', 'fava'),
  ('fama', 'lama'),
  ('fama', 'rama'),
  ('farda', 'sarda'),
  ('fato', 'foto'),
  ('fato', 'gato'),
  ('fato', 'jato'),
  ('fato', 'mato');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('fato', 'pato'),
  ('fato', 'rato'),
  ('fato', 'tato'),
  ('fava', 'cava'),
  ('fava', 'faca'),
  ('fava', 'fada'),
  ('fava', 'fala'),
  ('fava', 'fama'),
  ('fava', 'pava'),
  ('faz', 'paz'),
  ('fe', 'de'),
  ('fe', 'fi'),
  ('fe', 'le'),
  ('fe', 'me'),
  ('fe', 'pe'),
  ('fe', 're'),
  ('fe', 'se'),
  ('fe', 'te'),
  ('feia', 'ceia'),
  ('feia', 'deia'),
  ('feia', 'feio'),
  ('feia', 'meia'),
  ('feia', 'reia'),
  ('feia', 'teia'),
  ('feio', 'feia'),
  ('feio', 'frio'),
  ('feio', 'meio'),
  ('feira', 'beira'),
  ('feixe', 'peixe'),
  ('feltro', 'filtro'),
  ('festa', 'besta'),
  ('festa', 'cesta'),
  ('fi', 'ci'),
  ('fi', 'fe'),
  ('fi', 'li'),
  ('fica', 'bica'),
  ('fica', 'dica'),
  ('fica', 'faca'),
  ('fica', 'fila'),
  ('fica', 'fita');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('fica', 'foca'),
  ('fica', 'mica'),
  ('fica', 'pica'),
  ('fica', 'rica'),
  ('ficar', 'fixar'),
  ('ficar', 'picar'),
  ('figo', 'fino'),
  ('figo', 'fogo'),
  ('fila', 'fala'),
  ('fila', 'fica'),
  ('fila', 'fita'),
  ('fila', 'mila'),
  ('fila', 'vila'),
  ('filha', 'falha'),
  ('filha', 'filho'),
  ('filha', 'folha'),
  ('filha', 'pilha'),
  ('filho', 'filha'),
  ('filho', 'milho'),
  ('filtro', 'feltro'),
  ('fim', 'fio'),
  ('fim', 'mim'),
  ('fim', 'rim'),
  ('fim', 'sim'),
  ('fim', 'vim'),
  ('fino', 'figo'),
  ('fino', 'nino'),
  ('fino', 'pino'),
  ('fino', 'sino'),
  ('fio', 'fim'),
  ('fio', 'rio'),
  ('fio', 'tio'),
  ('fita', 'bita'),
  ('fita', 'dita'),
  ('fita', 'fica'),
  ('fita', 'fila'),
  ('fixar', 'ficar'),
  ('floco', 'bloco'),
  ('foca', 'boca'),
  ('foca', 'faca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('foca', 'fica'),
  ('foca', 'fora'),
  ('foca', 'roca'),
  ('foca', 'toca'),
  ('fofo', 'fogo'),
  ('fofo', 'foto'),
  ('fofo', 'mofo'),
  ('fogo', 'figo'),
  ('fogo', 'fofo'),
  ('fogo', 'foto'),
  ('fogo', 'jogo'),
  ('fogo', 'logo'),
  ('folga', 'folha'),
  ('folha', 'bolha'),
  ('folha', 'falha'),
  ('folha', 'filha'),
  ('folha', 'folga'),
  ('folha', 'rolha'),
  ('fome', 'come'),
  ('fome', 'fone'),
  ('fome', 'nome'),
  ('fone', 'fome'),
  ('fonte', 'forte'),
  ('fonte', 'monte'),
  ('fonte', 'ponte'),
  ('fora', 'cora'),
  ('fora', 'foca'),
  ('fora', 'hora'),
  ('fora', 'mora'),
  ('fora', 'nora'),
  ('fora', 'pora'),
  ('fora', 'tora'),
  ('forca', 'forma'),
  ('forca', 'porca'),
  ('forma', 'forca'),
  ('forno', 'morno'),
  ('forte', 'corte'),
  ('forte', 'fonte'),
  ('forte', 'norte'),
  ('forte', 'sorte');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('foto', 'fato'),
  ('foto', 'fofo'),
  ('foto', 'fogo'),
  ('foto', 'moto'),
  ('foto', 'voto'),
  ('fraco', 'braco'),
  ('frente', 'crente'),
  ('frio', 'feio'),
  ('frito', 'grito'),
  ('fruta', 'gruta'),
  ('fuba', 'cuba'),
  ('fuba', 'fuga'),
  ('fuba', 'juba'),
  ('fuba', 'tuba'),
  ('fuga', 'fuba'),
  ('fuga', 'ruga'),
  ('furar', 'jurar'),
  ('furo', 'duro'),
  ('furo', 'juro'),
  ('furo', 'muro'),
  ('furo', 'ouro'),
  ('furo', 'puro'),
  ('gabar', 'babar'),
  ('gado', 'dado'),
  ('gado', 'galo'),
  ('gado', 'gato'),
  ('gaia', 'gala'),
  ('gaia', 'gana'),
  ('gaia', 'guia'),
  ('gaia', 'maia'),
  ('gaia', 'raia'),
  ('gaia', 'saia'),
  ('gala', 'bala'),
  ('gala', 'cala'),
  ('gala', 'fala'),
  ('gala', 'gaia'),
  ('gala', 'galo'),
  ('gala', 'gana'),
  ('gala', 'gela'),
  ('gala', 'gola');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('gala', 'mala'),
  ('gala', 'pala'),
  ('gala', 'rala'),
  ('gala', 'sala'),
  ('gala', 'tala'),
  ('gala', 'vala'),
  ('galo', 'calo'),
  ('galo', 'gado'),
  ('galo', 'gala'),
  ('galo', 'gato'),
  ('galo', 'gelo'),
  ('galo', 'talo'),
  ('gana', 'bana'),
  ('gana', 'cana'),
  ('gana', 'gaia'),
  ('gana', 'gala'),
  ('gana', 'mana'),
  ('ganso', 'manso'),
  ('garca', 'barca'),
  ('garca', 'marca'),
  ('garota', 'garoto'),
  ('garoto', 'garota'),
  ('gasto', 'gosto'),
  ('gato', 'fato'),
  ('gato', 'gado'),
  ('gato', 'galo'),
  ('gato', 'jato'),
  ('gato', 'mato'),
  ('gato', 'pato'),
  ('gato', 'rato'),
  ('gato', 'tato'),
  ('gela', 'bela'),
  ('gela', 'cela'),
  ('gela', 'gala'),
  ('gela', 'gelo'),
  ('gela', 'gema'),
  ('gela', 'gola'),
  ('gela', 'mela'),
  ('gela', 'nela'),
  ('gela', 'rela');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('gela', 'sela'),
  ('gela', 'tela'),
  ('gela', 'vela'),
  ('gelo', 'belo'),
  ('gelo', 'galo'),
  ('gelo', 'gela'),
  ('gelo', 'selo'),
  ('gelo', 'velo'),
  ('gema', 'gela'),
  ('gema', 'lema'),
  ('gema', 'rema'),
  ('gema', 'tema'),
  ('gente', 'dente'),
  ('gente', 'lente'),
  ('gente', 'pente'),
  ('gente', 'rente'),
  ('gira', 'giro'),
  ('gira', 'lira'),
  ('gira', 'mira'),
  ('gira', 'pira'),
  ('gira', 'tira'),
  ('gira', 'vira'),
  ('girar', 'mirar'),
  ('girar', 'tirar'),
  ('girar', 'virar'),
  ('giro', 'gira'),
  ('giro', 'tiro'),
  ('gol', 'sol'),
  ('gola', 'bola'),
  ('gola', 'cola'),
  ('gola', 'gala'),
  ('gola', 'gela'),
  ('gola', 'gole'),
  ('gola', 'gota'),
  ('gola', 'mola'),
  ('gola', 'rola'),
  ('gola', 'sola'),
  ('gole', 'gola'),
  ('gole', 'mole'),
  ('gole', 'pole');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('gordo', 'gorro'),
  ('gordo', 'tordo'),
  ('gorro', 'gordo'),
  ('gorro', 'morro'),
  ('gosta', 'costa'),
  ('gosta', 'gosto'),
  ('gosto', 'gasto'),
  ('gosto', 'gosta'),
  ('gosto', 'rosto'),
  ('gota', 'bota'),
  ('gota', 'gola'),
  ('gota', 'nota'),
  ('gota', 'rota'),
  ('gota', 'vota'),
  ('graca', 'grama'),
  ('graca', 'grana'),
  ('graca', 'graxa'),
  ('graca', 'praca'),
  ('graca', 'traca'),
  ('grade', 'grave'),
  ('grade', 'grude'),
  ('grama', 'graca'),
  ('grama', 'grana'),
  ('grama', 'graxa'),
  ('grana', 'graca'),
  ('grana', 'grama'),
  ('grana', 'graxa'),
  ('grao', 'grau'),
  ('grau', 'grao'),
  ('grave', 'grade'),
  ('grave', 'greve'),
  ('grave', 'trave'),
  ('graxa', 'graca'),
  ('graxa', 'grama'),
  ('graxa', 'grana'),
  ('greve', 'breve'),
  ('greve', 'grave'),
  ('grilo', 'grito'),
  ('grito', 'frito'),
  ('grito', 'grilo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('grude', 'grade'),
  ('gruta', 'fruta'),
  ('guia', 'cuia'),
  ('guia', 'gaia'),
  ('hora', 'cora'),
  ('hora', 'fora'),
  ('hora', 'mora'),
  ('hora', 'nora'),
  ('hora', 'pora'),
  ('hora', 'tora'),
  ('horta', 'porta'),
  ('horta', 'torta'),
  ('iate', 'bate'),
  ('ioga', 'joga'),
  ('ioga', 'toga'),
  ('ira', 'ora'),
  ('iria', 'cria'),
  ('iria', 'irma'),
  ('irma', 'iria'),
  ('jaca', 'caca'),
  ('jaca', 'faca'),
  ('jaca', 'jeca'),
  ('jaca', 'maca'),
  ('jaca', 'raca'),
  ('jaca', 'saca'),
  ('jaca', 'taca'),
  ('jaca', 'vaca'),
  ('janela', 'canela'),
  ('janela', 'panela'),
  ('jarra', 'barra'),
  ('jarra', 'jarro'),
  ('jarro', 'carro'),
  ('jarro', 'jarra'),
  ('jato', 'fato'),
  ('jato', 'gato'),
  ('jato', 'mato'),
  ('jato', 'pato'),
  ('jato', 'rato'),
  ('jato', 'tato'),
  ('jeca', 'jaca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('jeca', 'peca'),
  ('jeca', 'seca'),
  ('jeca', 'teca'),
  ('jeito', 'peito'),
  ('jia', 'bia'),
  ('jia', 'dia'),
  ('jia', 'pia'),
  ('jia', 'ria'),
  ('jia', 'tia'),
  ('jia', 'via'),
  ('joelho', 'coelho'),
  ('joga', 'ioga'),
  ('joga', 'jogo'),
  ('joga', 'joia'),
  ('joga', 'toga'),
  ('jogo', 'fogo'),
  ('jogo', 'joga'),
  ('jogo', 'logo'),
  ('joia', 'joga'),
  ('juba', 'cuba'),
  ('juba', 'fuba'),
  ('juba', 'tuba'),
  ('junta', 'junto'),
  ('junto', 'junta'),
  ('junto', 'justo'),
  ('jurar', 'furar'),
  ('juro', 'duro'),
  ('juro', 'furo'),
  ('juro', 'muro'),
  ('juro', 'ouro'),
  ('juro', 'puro'),
  ('justo', 'junto'),
  ('justo', 'susto'),
  ('la', 'le'),
  ('la', 'li'),
  ('la', 'lo'),
  ('la', 'lu'),
  ('la', 'ma'),
  ('la', 'pa'),
  ('lada', 'cada');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('lada', 'fada'),
  ('lada', 'lama'),
  ('lada', 'lata'),
  ('lada', 'lida'),
  ('lada', 'nada'),
  ('lago', 'lavo'),
  ('lago', 'logo'),
  ('lago', 'mago'),
  ('lago', 'pago'),
  ('lago', 'vago'),
  ('laje', 'lave'),
  ('lama', 'cama'),
  ('lama', 'dama'),
  ('lama', 'fama'),
  ('lama', 'lada'),
  ('lama', 'lata'),
  ('lama', 'lema'),
  ('lama', 'lima'),
  ('lama', 'rama'),
  ('lanca', 'banca'),
  ('lanca', 'danca'),
  ('lanca', 'lasca'),
  ('lanca', 'manca'),
  ('lasca', 'casca'),
  ('lasca', 'lanca'),
  ('lata', 'data'),
  ('lata', 'lada'),
  ('lata', 'lama'),
  ('lata', 'luta'),
  ('lata', 'mata'),
  ('lata', 'nata'),
  ('lata', 'pata'),
  ('lavar', 'cavar'),
  ('lavar', 'levar'),
  ('lave', 'laje'),
  ('lave', 'lavo'),
  ('lave', 'leve'),
  ('lave', 'nave'),
  ('lavo', 'lago'),
  ('lavo', 'lave');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('lavo', 'levo'),
  ('le', 'de'),
  ('le', 'fe'),
  ('le', 'la'),
  ('le', 'li'),
  ('le', 'lo'),
  ('le', 'lu'),
  ('le', 'me'),
  ('le', 'pe'),
  ('le', 're'),
  ('le', 'se'),
  ('le', 'te'),
  ('leao', 'levo'),
  ('lega', 'lema'),
  ('lega', 'leoa'),
  ('lega', 'leva'),
  ('lega', 'liga'),
  ('lega', 'nega'),
  ('lega', 'pega'),
  ('lega', 'rega'),
  ('lei', 'rei'),
  ('lei', 'sei'),
  ('leite', 'lente'),
  ('lema', 'gema'),
  ('lema', 'lama'),
  ('lema', 'lega'),
  ('lema', 'leme'),
  ('lema', 'leoa'),
  ('lema', 'leva'),
  ('lema', 'lima'),
  ('lema', 'rema'),
  ('lema', 'tema'),
  ('leme', 'lema'),
  ('leme', 'leve'),
  ('leme', 'teme'),
  ('lenco', 'lento'),
  ('lenha', 'linha'),
  ('lenha', 'senha'),
  ('lente', 'dente'),
  ('lente', 'gente');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('lente', 'leite'),
  ('lente', 'lento'),
  ('lente', 'pente'),
  ('lente', 'rente'),
  ('lento', 'lenco'),
  ('lento', 'lente'),
  ('lento', 'vento'),
  ('leoa', 'lega'),
  ('leoa', 'lema'),
  ('leoa', 'leva'),
  ('leva', 'lega'),
  ('leva', 'lema'),
  ('leva', 'leoa'),
  ('leva', 'leve'),
  ('leva', 'levo'),
  ('leva', 'luva'),
  ('levar', 'lavar'),
  ('leve', 'lave'),
  ('leve', 'leme'),
  ('leve', 'leva'),
  ('leve', 'levo'),
  ('leve', 'neve'),
  ('levo', 'lavo'),
  ('levo', 'leao'),
  ('levo', 'leva'),
  ('levo', 'leve'),
  ('li', 'ci'),
  ('li', 'fi'),
  ('li', 'la'),
  ('li', 'le'),
  ('li', 'lo'),
  ('li', 'lu'),
  ('lida', 'lada'),
  ('lida', 'liga'),
  ('lida', 'lima'),
  ('lida', 'lira'),
  ('lida', 'lixa'),
  ('lida', 'vida'),
  ('liga', 'lega'),
  ('liga', 'lida');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('liga', 'lima'),
  ('liga', 'lira'),
  ('liga', 'lixa'),
  ('ligar', 'lugar'),
  ('lima', 'cima'),
  ('lima', 'lama'),
  ('lima', 'lema'),
  ('lima', 'lida'),
  ('lima', 'liga'),
  ('lima', 'limo'),
  ('lima', 'lira'),
  ('lima', 'lixa'),
  ('lima', 'rima'),
  ('limao', 'limpo'),
  ('limo', 'lima'),
  ('limo', 'liso'),
  ('limo', 'lixo'),
  ('limo', 'mimo'),
  ('limpa', 'limpo'),
  ('limpo', 'limao'),
  ('limpo', 'limpa'),
  ('linha', 'lenha'),
  ('linha', 'pinha'),
  ('linha', 'rinha'),
  ('lira', 'gira'),
  ('lira', 'lida'),
  ('lira', 'liga'),
  ('lira', 'lima'),
  ('lira', 'lixa'),
  ('lira', 'mira'),
  ('lira', 'pira'),
  ('lira', 'tira'),
  ('lira', 'vira'),
  ('liso', 'limo'),
  ('liso', 'lixo'),
  ('liso', 'piso'),
  ('liso', 'riso'),
  ('lista', 'pista'),
  ('livre', 'livro'),
  ('livro', 'livre');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('lixa', 'lida'),
  ('lixa', 'liga'),
  ('lixa', 'lima'),
  ('lixa', 'lira'),
  ('lixa', 'lixo'),
  ('lixo', 'eixo'),
  ('lixo', 'limo'),
  ('lixo', 'liso'),
  ('lixo', 'lixa'),
  ('lixo', 'luxo'),
  ('lo', 'do'),
  ('lo', 'la'),
  ('lo', 'le'),
  ('lo', 'li'),
  ('lo', 'lu'),
  ('lo', 'no'),
  ('lo', 'so'),
  ('lobo', 'bobo'),
  ('lobo', 'logo'),
  ('logo', 'fogo'),
  ('logo', 'jogo'),
  ('logo', 'lago'),
  ('logo', 'lobo'),
  ('loja', 'lona'),
  ('lona', 'dona'),
  ('lona', 'loja'),
  ('lona', 'tona'),
  ('lona', 'zona'),
  ('longe', 'monge'),
  ('louco', 'louro'),
  ('louco', 'pouco'),
  ('louro', 'louco'),
  ('louro', 'touro'),
  ('lu', 'eu'),
  ('lu', 'la'),
  ('lu', 'le'),
  ('lu', 'li'),
  ('lu', 'lo'),
  ('lua', 'cua'),
  ('lua', 'dua');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('lua', 'luz'),
  ('lua', 'nua'),
  ('lua', 'pua'),
  ('lua', 'rua'),
  ('lua', 'sua'),
  ('lua', 'tua'),
  ('lugar', 'ligar'),
  ('lugar', 'lutar'),
  ('luta', 'lata'),
  ('luta', 'luva'),
  ('lutar', 'lugar'),
  ('luva', 'leva'),
  ('luva', 'luta'),
  ('luxo', 'lixo'),
  ('luz', 'lua'),
  ('ma', 'la'),
  ('ma', 'me'),
  ('ma', 'pa'),
  ('maca', 'caca'),
  ('maca', 'faca'),
  ('maca', 'jaca'),
  ('maca', 'maco'),
  ('maca', 'maia'),
  ('maca', 'mala'),
  ('maca', 'mana'),
  ('maca', 'mapa'),
  ('maca', 'mata'),
  ('maca', 'mica'),
  ('maca', 'raca'),
  ('maca', 'saca'),
  ('maca', 'taca'),
  ('maca', 'vaca'),
  ('macia', 'bacia'),
  ('macia', 'macio'),
  ('macia', 'magia'),
  ('macia', 'maria'),
  ('macio', 'macia'),
  ('maco', 'maca'),
  ('maco', 'mago'),
  ('maco', 'mano');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('maco', 'mato'),
  ('maco', 'mico'),
  ('maco', 'saco'),
  ('maco', 'taco'),
  ('magia', 'macia'),
  ('magia', 'maria'),
  ('mago', 'lago'),
  ('mago', 'maco'),
  ('mago', 'mano'),
  ('mago', 'mato'),
  ('mago', 'pago'),
  ('mago', 'vago'),
  ('maia', 'gaia'),
  ('maia', 'maca'),
  ('maia', 'mala'),
  ('maia', 'mana'),
  ('maia', 'mapa'),
  ('maia', 'mata'),
  ('maia', 'meia'),
  ('maia', 'raia'),
  ('maia', 'saia'),
  ('mal', 'cal'),
  ('mal', 'mao'),
  ('mal', 'mar'),
  ('mal', 'mel'),
  ('mal', 'mil'),
  ('mal', 'sal'),
  ('mala', 'bala'),
  ('mala', 'cala'),
  ('mala', 'fala'),
  ('mala', 'gala'),
  ('mala', 'maca'),
  ('mala', 'maia'),
  ('mala', 'mana'),
  ('mala', 'mapa'),
  ('mala', 'mata'),
  ('mala', 'mela'),
  ('mala', 'mila'),
  ('mala', 'mola'),
  ('mala', 'mula');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('mala', 'pala'),
  ('mala', 'rala'),
  ('mala', 'sala'),
  ('mala', 'tala'),
  ('mala', 'vala'),
  ('malha', 'falha'),
  ('malha', 'manha'),
  ('malha', 'palha'),
  ('mana', 'bana'),
  ('mana', 'cana'),
  ('mana', 'gana'),
  ('mana', 'maca'),
  ('mana', 'maia'),
  ('mana', 'mala'),
  ('mana', 'mano'),
  ('mana', 'mapa'),
  ('mana', 'mata'),
  ('mana', 'mina'),
  ('manca', 'banca'),
  ('manca', 'danca'),
  ('manca', 'lanca'),
  ('manca', 'manda'),
  ('manca', 'manga'),
  ('manca', 'manha'),
  ('manca', 'manta'),
  ('manca', 'marca'),
  ('manda', 'banda'),
  ('manda', 'manca'),
  ('manda', 'manga'),
  ('manda', 'manha'),
  ('manda', 'manta'),
  ('manga', 'canga'),
  ('manga', 'manca'),
  ('manga', 'manda'),
  ('manga', 'manha'),
  ('manga', 'manta'),
  ('mangue', 'sangue'),
  ('manha', 'banha'),
  ('manha', 'malha'),
  ('manha', 'manca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('manha', 'manda'),
  ('manha', 'manga'),
  ('manha', 'manho'),
  ('manha', 'manta'),
  ('manho', 'banho'),
  ('manho', 'manha'),
  ('manho', 'manso'),
  ('mano', 'bano'),
  ('mano', 'maco'),
  ('mano', 'mago'),
  ('mano', 'mana'),
  ('mano', 'mato'),
  ('mano', 'mono'),
  ('mano', 'pano'),
  ('manso', 'ganso'),
  ('manso', 'manho'),
  ('manta', 'canta'),
  ('manta', 'manca'),
  ('manta', 'manda'),
  ('manta', 'manga'),
  ('manta', 'manha'),
  ('mao', 'cao'),
  ('mao', 'mal'),
  ('mao', 'mar'),
  ('mao', 'moo'),
  ('mao', 'nao'),
  ('mao', 'pao'),
  ('mao', 'tao'),
  ('mapa', 'capa'),
  ('mapa', 'maca'),
  ('mapa', 'maia'),
  ('mapa', 'mala'),
  ('mapa', 'mana'),
  ('mapa', 'mata'),
  ('mapa', 'papa'),
  ('mapa', 'rapa'),
  ('mapa', 'tapa'),
  ('mar', 'bar'),
  ('mar', 'dar'),
  ('mar', 'mal');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('mar', 'mao'),
  ('mar', 'par'),
  ('marca', 'barca'),
  ('marca', 'garca'),
  ('marca', 'manca'),
  ('marca', 'maria'),
  ('maria', 'macia'),
  ('maria', 'magia'),
  ('maria', 'marca'),
  ('massa', 'passa'),
  ('mata', 'data'),
  ('mata', 'lata'),
  ('mata', 'maca'),
  ('mata', 'maia'),
  ('mata', 'mala'),
  ('mata', 'mana'),
  ('mata', 'mapa'),
  ('mata', 'mato'),
  ('mata', 'meta'),
  ('mata', 'nata'),
  ('mata', 'pata'),
  ('mato', 'fato'),
  ('mato', 'gato'),
  ('mato', 'jato'),
  ('mato', 'maco'),
  ('mato', 'mago'),
  ('mato', 'mano'),
  ('mato', 'mata'),
  ('mato', 'moto'),
  ('mato', 'pato'),
  ('mato', 'rato'),
  ('mato', 'tato'),
  ('me', 'de'),
  ('me', 'fe'),
  ('me', 'le'),
  ('me', 'ma'),
  ('me', 'pe'),
  ('me', 're'),
  ('me', 'se'),
  ('me', 'te');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('medir', 'pedir'),
  ('medo', 'cedo'),
  ('medo', 'dedo'),
  ('medo', 'meio'),
  ('medo', 'mudo'),
  ('meia', 'ceia'),
  ('meia', 'deia'),
  ('meia', 'feia'),
  ('meia', 'maia'),
  ('meia', 'meio'),
  ('meia', 'mela'),
  ('meia', 'mesa'),
  ('meia', 'meta'),
  ('meia', 'reia'),
  ('meia', 'teia'),
  ('meiga', 'meigo'),
  ('meigo', 'meiga'),
  ('meio', 'feio'),
  ('meio', 'medo'),
  ('meio', 'meia'),
  ('mel', 'mal'),
  ('mel', 'mes'),
  ('mel', 'meu'),
  ('mel', 'mil'),
  ('mela', 'bela'),
  ('mela', 'cela'),
  ('mela', 'gela'),
  ('mela', 'mala'),
  ('mela', 'meia'),
  ('mela', 'mesa'),
  ('mela', 'meta'),
  ('mela', 'mila'),
  ('mela', 'mola'),
  ('mela', 'mula'),
  ('mela', 'nela'),
  ('mela', 'rela'),
  ('mela', 'sela'),
  ('mela', 'tela'),
  ('mela', 'vela'),
  ('menina', 'menino');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('menino', 'menina'),
  ('mes', 'mel'),
  ('mes', 'meu'),
  ('mesa', 'meia'),
  ('mesa', 'mela'),
  ('mesa', 'meta'),
  ('mesa', 'pesa'),
  ('meta', 'beta'),
  ('meta', 'mata'),
  ('meta', 'meia'),
  ('meta', 'mela'),
  ('meta', 'mesa'),
  ('meta', 'neta'),
  ('meta', 'reta'),
  ('meta', 'seta'),
  ('meu', 'ceu'),
  ('meu', 'mel'),
  ('meu', 'mes'),
  ('meu', 'teu'),
  ('mica', 'bica'),
  ('mica', 'dica'),
  ('mica', 'fica'),
  ('mica', 'maca'),
  ('mica', 'mico'),
  ('mica', 'mika'),
  ('mica', 'mila'),
  ('mica', 'mina'),
  ('mica', 'mira'),
  ('mica', 'pica'),
  ('mica', 'rica'),
  ('mico', 'bico'),
  ('mico', 'maco'),
  ('mico', 'mica'),
  ('mico', 'mimo'),
  ('mico', 'pico'),
  ('mico', 'rico'),
  ('mika', 'mica'),
  ('mika', 'mila'),
  ('mika', 'mina'),
  ('mika', 'mira');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('mil', 'mal'),
  ('mil', 'mel'),
  ('mil', 'mim'),
  ('mila', 'fila'),
  ('mila', 'mala'),
  ('mila', 'mela'),
  ('mila', 'mica'),
  ('mila', 'mika'),
  ('mila', 'mina'),
  ('mila', 'mira'),
  ('mila', 'mola'),
  ('mila', 'mula'),
  ('mila', 'vila'),
  ('milho', 'filho'),
  ('milho', 'molho'),
  ('mim', 'fim'),
  ('mim', 'mil'),
  ('mim', 'rim'),
  ('mim', 'sim'),
  ('mim', 'vim'),
  ('mimo', 'limo'),
  ('mimo', 'mico'),
  ('mina', 'mana'),
  ('mina', 'mica'),
  ('mina', 'mika'),
  ('mina', 'mila'),
  ('mina', 'mira'),
  ('mina', 'nina'),
  ('mina', 'pina'),
  ('mina', 'tina'),
  ('mira', 'gira'),
  ('mira', 'lira'),
  ('mira', 'mica'),
  ('mira', 'mika'),
  ('mira', 'mila'),
  ('mira', 'mina'),
  ('mira', 'mora'),
  ('mira', 'pira'),
  ('mira', 'tira'),
  ('mira', 'vira');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('mirar', 'girar'),
  ('mirar', 'morar'),
  ('mirar', 'tirar'),
  ('mirar', 'virar'),
  ('moa', 'boa'),
  ('moa', 'doa'),
  ('moa', 'moo'),
  ('moa', 'poa'),
  ('moa', 'voa'),
  ('mocho', 'molho'),
  ('moda', 'mola'),
  ('moda', 'mora'),
  ('moda', 'muda'),
  ('moda', 'poda'),
  ('moda', 'roda'),
  ('moda', 'soda'),
  ('moda', 'toda'),
  ('moer', 'doer'),
  ('mofo', 'fofo'),
  ('mofo', 'mono'),
  ('mofo', 'moto'),
  ('mola', 'bola'),
  ('mola', 'cola'),
  ('mola', 'gola'),
  ('mola', 'mala'),
  ('mola', 'mela'),
  ('mola', 'mila'),
  ('mola', 'moda'),
  ('mola', 'mole'),
  ('mola', 'mora'),
  ('mola', 'mula'),
  ('mola', 'rola'),
  ('mola', 'sola'),
  ('molde', 'morde'),
  ('mole', 'gole'),
  ('mole', 'mola'),
  ('mole', 'pole'),
  ('molho', 'milho'),
  ('molho', 'mocho'),
  ('monge', 'longe');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('monge', 'monte'),
  ('mono', 'dono'),
  ('mono', 'mano'),
  ('mono', 'mofo'),
  ('mono', 'moto'),
  ('mono', 'sono'),
  ('mono', 'tono'),
  ('monte', 'fonte'),
  ('monte', 'monge'),
  ('monte', 'ponte'),
  ('moo', 'mao'),
  ('moo', 'moa'),
  ('moo', 'voo'),
  ('mora', 'cora'),
  ('mora', 'fora'),
  ('mora', 'hora'),
  ('mora', 'mira'),
  ('mora', 'moda'),
  ('mora', 'mola'),
  ('mora', 'nora'),
  ('mora', 'pora'),
  ('mora', 'tora'),
  ('morar', 'mirar'),
  ('morde', 'molde'),
  ('morno', 'forno'),
  ('morno', 'morro'),
  ('morro', 'gorro'),
  ('morro', 'morno'),
  ('moto', 'foto'),
  ('moto', 'mato'),
  ('moto', 'mofo'),
  ('moto', 'mono'),
  ('moto', 'voto'),
  ('muda', 'moda'),
  ('muda', 'mudo'),
  ('muda', 'mula'),
  ('mudo', 'medo'),
  ('mudo', 'muda'),
  ('mudo', 'muro'),
  ('mudo', 'tudo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('mula', 'aula'),
  ('mula', 'mala'),
  ('mula', 'mela'),
  ('mula', 'mila'),
  ('mula', 'mola'),
  ('mula', 'muda'),
  ('mula', 'pula'),
  ('muro', 'duro'),
  ('muro', 'furo'),
  ('muro', 'juro'),
  ('muro', 'mudo'),
  ('muro', 'ouro'),
  ('muro', 'puro'),
  ('nabo', 'cabo'),
  ('nabo', 'rabo'),
  ('nada', 'cada'),
  ('nada', 'fada'),
  ('nada', 'lada'),
  ('nada', 'nata'),
  ('nao', 'cao'),
  ('nao', 'mao'),
  ('nao', 'pao'),
  ('nao', 'tao'),
  ('nata', 'data'),
  ('nata', 'lata'),
  ('nata', 'mata'),
  ('nata', 'nada'),
  ('nata', 'neta'),
  ('nata', 'nota'),
  ('nata', 'pata'),
  ('nave', 'lave'),
  ('nave', 'neve'),
  ('nave', 'nove'),
  ('nega', 'lega'),
  ('nega', 'nela'),
  ('nega', 'neta'),
  ('nega', 'pega'),
  ('nega', 'rega'),
  ('nela', 'bela'),
  ('nela', 'cela');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('nela', 'gela'),
  ('nela', 'mela'),
  ('nela', 'nega'),
  ('nela', 'nele'),
  ('nela', 'neta'),
  ('nela', 'rela'),
  ('nela', 'sela'),
  ('nela', 'tela'),
  ('nela', 'vela'),
  ('nele', 'nela'),
  ('nele', 'neve'),
  ('nele', 'pele'),
  ('neta', 'beta'),
  ('neta', 'meta'),
  ('neta', 'nata'),
  ('neta', 'nega'),
  ('neta', 'nela'),
  ('neta', 'neto'),
  ('neta', 'nota'),
  ('neta', 'reta'),
  ('neta', 'seta'),
  ('neto', 'neta'),
  ('neto', 'reto'),
  ('neto', 'teto'),
  ('neve', 'leve'),
  ('neve', 'nave'),
  ('neve', 'nele'),
  ('neve', 'nove'),
  ('nina', 'mina'),
  ('nina', 'nino'),
  ('nina', 'pina'),
  ('nina', 'tina'),
  ('ninho', 'pinho'),
  ('ninho', 'vinho'),
  ('nino', 'fino'),
  ('nino', 'nina'),
  ('nino', 'pino'),
  ('nino', 'sino'),
  ('no', 'do'),
  ('no', 'lo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('no', 'so'),
  ('nobre', 'cobre'),
  ('nobre', 'pobre'),
  ('noite', 'norte'),
  ('noiva', 'noivo'),
  ('noivo', 'noiva'),
  ('nome', 'come'),
  ('nome', 'fome'),
  ('nome', 'nove'),
  ('nora', 'cora'),
  ('nora', 'fora'),
  ('nora', 'hora'),
  ('nora', 'mora'),
  ('nora', 'nota'),
  ('nora', 'pora'),
  ('nora', 'tora'),
  ('norte', 'corte'),
  ('norte', 'forte'),
  ('norte', 'noite'),
  ('norte', 'sorte'),
  ('nota', 'bota'),
  ('nota', 'gota'),
  ('nota', 'nata'),
  ('nota', 'neta'),
  ('nota', 'nora'),
  ('nota', 'rota'),
  ('nota', 'vota'),
  ('nove', 'nave'),
  ('nove', 'neve'),
  ('nove', 'nome'),
  ('nove', 'novo'),
  ('novo', 'nove'),
  ('novo', 'vovo'),
  ('nua', 'cua'),
  ('nua', 'dua'),
  ('nua', 'lua'),
  ('nua', 'nus'),
  ('nua', 'pua'),
  ('nua', 'rua'),
  ('nua', 'sua');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('nua', 'tua'),
  ('nus', 'nua'),
  ('oca', 'ora'),
  ('oito', 'dito'),
  ('oito', 'pito'),
  ('oito', 'rito'),
  ('onca', 'onda'),
  ('onda', 'onca'),
  ('onda', 'onde'),
  ('onde', 'onda'),
  ('onde', 'onze'),
  ('onze', 'onde'),
  ('ora', 'ira'),
  ('ora', 'oca'),
  ('orelha', 'ovelha'),
  ('os', 'as'),
  ('ouro', 'duro'),
  ('ouro', 'furo'),
  ('ouro', 'juro'),
  ('ouro', 'muro'),
  ('ouro', 'puro'),
  ('ovelha', 'orelha'),
  ('pa', 'la'),
  ('pa', 'ma'),
  ('pa', 'pe'),
  ('paga', 'caga'),
  ('paga', 'pago'),
  ('paga', 'pala'),
  ('paga', 'papa'),
  ('paga', 'para'),
  ('paga', 'pata'),
  ('paga', 'pava'),
  ('paga', 'pega'),
  ('paga', 'vaga'),
  ('pagar', 'pegar'),
  ('pagar', 'vagar'),
  ('pago', 'lago'),
  ('pago', 'mago'),
  ('pago', 'paga'),
  ('pago', 'pano');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pago', 'pato'),
  ('pago', 'vago'),
  ('pai', 'pao'),
  ('pai', 'par'),
  ('pai', 'paz'),
  ('pala', 'bala'),
  ('pala', 'cala'),
  ('pala', 'fala'),
  ('pala', 'gala'),
  ('pala', 'mala'),
  ('pala', 'paga'),
  ('pala', 'papa'),
  ('pala', 'para'),
  ('pala', 'pata'),
  ('pala', 'pava'),
  ('pala', 'pula'),
  ('pala', 'rala'),
  ('pala', 'sala'),
  ('pala', 'tala'),
  ('pala', 'vala'),
  ('palco', 'talco'),
  ('palha', 'falha'),
  ('palha', 'malha'),
  ('palha', 'palma'),
  ('palha', 'pilha'),
  ('palma', 'calma'),
  ('palma', 'palha'),
  ('panela', 'canela'),
  ('panela', 'janela'),
  ('pano', 'bano'),
  ('pano', 'mano'),
  ('pano', 'pago'),
  ('pano', 'pato'),
  ('pano', 'pino'),
  ('pao', 'cao'),
  ('pao', 'mao'),
  ('pao', 'nao'),
  ('pao', 'pai'),
  ('pao', 'par'),
  ('pao', 'paz');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pao', 'tao'),
  ('papa', 'capa'),
  ('papa', 'mapa'),
  ('papa', 'paga'),
  ('papa', 'pala'),
  ('papa', 'para'),
  ('papa', 'pata'),
  ('papa', 'pava'),
  ('papa', 'pipa'),
  ('papa', 'popa'),
  ('papa', 'rapa'),
  ('papa', 'tapa'),
  ('par', 'bar'),
  ('par', 'dar'),
  ('par', 'mar'),
  ('par', 'pai'),
  ('par', 'pao'),
  ('par', 'paz'),
  ('para', 'cara'),
  ('para', 'paga'),
  ('para', 'pala'),
  ('para', 'papa'),
  ('para', 'pare'),
  ('para', 'pata'),
  ('para', 'pava'),
  ('para', 'pera'),
  ('para', 'pira'),
  ('para', 'pora'),
  ('para', 'pura'),
  ('para', 'rara'),
  ('para', 'tara'),
  ('para', 'vara'),
  ('pare', 'para'),
  ('passa', 'massa'),
  ('passa', 'pasta'),
  ('pasta', 'basta'),
  ('pasta', 'casta'),
  ('pasta', 'passa'),
  ('pasta', 'pista'),
  ('pata', 'data');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pata', 'lata'),
  ('pata', 'mata'),
  ('pata', 'nata'),
  ('pata', 'paga'),
  ('pata', 'pala'),
  ('pata', 'papa'),
  ('pata', 'para'),
  ('pata', 'pato'),
  ('pata', 'pava'),
  ('pato', 'fato'),
  ('pato', 'gato'),
  ('pato', 'jato'),
  ('pato', 'mato'),
  ('pato', 'pago'),
  ('pato', 'pano'),
  ('pato', 'pata'),
  ('pato', 'pito'),
  ('pato', 'rato'),
  ('pato', 'tato'),
  ('pava', 'cava'),
  ('pava', 'fava'),
  ('pava', 'paga'),
  ('pava', 'pala'),
  ('pava', 'papa'),
  ('pava', 'para'),
  ('pava', 'pata'),
  ('paz', 'faz'),
  ('paz', 'pai'),
  ('paz', 'pao'),
  ('paz', 'par'),
  ('pe', 'de'),
  ('pe', 'fe'),
  ('pe', 'le'),
  ('pe', 'me'),
  ('pe', 'pa'),
  ('pe', 're'),
  ('pe', 'se'),
  ('pe', 'te'),
  ('peba', 'peca'),
  ('peba', 'pega');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('peba', 'pena'),
  ('peba', 'pera'),
  ('peba', 'pesa'),
  ('peca', 'jeca'),
  ('peca', 'peba'),
  ('peca', 'pega'),
  ('peca', 'pena'),
  ('peca', 'pera'),
  ('peca', 'pesa'),
  ('peca', 'pica'),
  ('peca', 'seca'),
  ('peca', 'teca'),
  ('pede', 'dede'),
  ('pede', 'pedi'),
  ('pede', 'pele'),
  ('pede', 'rede'),
  ('pede', 'sede'),
  ('pedi', 'pede'),
  ('pedir', 'medir'),
  ('pega', 'lega'),
  ('pega', 'nega'),
  ('pega', 'paga'),
  ('pega', 'peba'),
  ('pega', 'peca'),
  ('pega', 'pena'),
  ('pega', 'pera'),
  ('pega', 'pesa'),
  ('pega', 'rega'),
  ('pegar', 'cegar'),
  ('pegar', 'pagar'),
  ('pegar', 'pesar'),
  ('pegar', 'regar'),
  ('peito', 'jeito'),
  ('peixe', 'feixe'),
  ('pele', 'nele'),
  ('pele', 'pede'),
  ('pele', 'pole'),
  ('pena', 'cena'),
  ('pena', 'peba'),
  ('pena', 'peca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pena', 'pega'),
  ('pena', 'pera'),
  ('pena', 'pesa'),
  ('pena', 'pina'),
  ('pena', 'sena'),
  ('pena', 'vena'),
  ('penca', 'benca'),
  ('penca', 'pensa'),
  ('penca', 'pesca'),
  ('pensa', 'penca'),
  ('pente', 'dente'),
  ('pente', 'gente'),
  ('pente', 'lente'),
  ('pente', 'ponte'),
  ('pente', 'rente'),
  ('pera', 'para'),
  ('pera', 'peba'),
  ('pera', 'peca'),
  ('pera', 'pega'),
  ('pera', 'pena'),
  ('pera', 'peru'),
  ('pera', 'pesa'),
  ('pera', 'pira'),
  ('pera', 'pora'),
  ('pera', 'pura'),
  ('pera', 'vera'),
  ('peru', 'pera'),
  ('pesa', 'mesa'),
  ('pesa', 'peba'),
  ('pesa', 'peca'),
  ('pesa', 'pega'),
  ('pesa', 'pena'),
  ('pesa', 'pera'),
  ('pesa', 'peso'),
  ('pesa', 'pisa'),
  ('pesar', 'pegar'),
  ('pesca', 'penca'),
  ('peso', 'pesa'),
  ('peso', 'piso'),
  ('pia', 'bia');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pia', 'dia'),
  ('pia', 'jia'),
  ('pia', 'poa'),
  ('pia', 'pua'),
  ('pia', 'ria'),
  ('pia', 'tia'),
  ('pia', 'via'),
  ('piano', 'plano'),
  ('pica', 'bica'),
  ('pica', 'dica'),
  ('pica', 'fica'),
  ('pica', 'mica'),
  ('pica', 'peca'),
  ('pica', 'pico'),
  ('pica', 'pina'),
  ('pica', 'pipa'),
  ('pica', 'pira'),
  ('pica', 'pisa'),
  ('pica', 'rica'),
  ('picar', 'ficar'),
  ('pico', 'bico'),
  ('pico', 'mico'),
  ('pico', 'pica'),
  ('pico', 'pino'),
  ('pico', 'piso'),
  ('pico', 'pito'),
  ('pico', 'poco'),
  ('pico', 'rico'),
  ('pilha', 'filha'),
  ('pilha', 'palha'),
  ('pilha', 'pinha'),
  ('pina', 'mina'),
  ('pina', 'nina'),
  ('pina', 'pena'),
  ('pina', 'pica'),
  ('pina', 'pino'),
  ('pina', 'pipa'),
  ('pina', 'pira'),
  ('pina', 'pisa'),
  ('pina', 'tina');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pinga', 'pingo'),
  ('pinga', 'pinha'),
  ('pinga', 'pinta'),
  ('pingo', 'bingo'),
  ('pingo', 'pinga'),
  ('pingo', 'pinho'),
  ('pingo', 'pinto'),
  ('pinha', 'linha'),
  ('pinha', 'pilha'),
  ('pinha', 'pinga'),
  ('pinha', 'pinho'),
  ('pinha', 'pinta'),
  ('pinha', 'rinha'),
  ('pinho', 'ninho'),
  ('pinho', 'pingo'),
  ('pinho', 'pinha'),
  ('pinho', 'pinto'),
  ('pinho', 'punho'),
  ('pinho', 'vinho'),
  ('pino', 'fino'),
  ('pino', 'nino'),
  ('pino', 'pano'),
  ('pino', 'pico'),
  ('pino', 'pina'),
  ('pino', 'piso'),
  ('pino', 'pito'),
  ('pino', 'sino'),
  ('pinta', 'cinta'),
  ('pinta', 'pinga'),
  ('pinta', 'pinha'),
  ('pinta', 'pinto'),
  ('pinta', 'pista'),
  ('pinta', 'tinta'),
  ('pinto', 'cinto'),
  ('pinto', 'pingo'),
  ('pinto', 'pinho'),
  ('pinto', 'pinta'),
  ('pinto', 'ponto'),
  ('pipa', 'papa'),
  ('pipa', 'pica');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('pipa', 'pina'),
  ('pipa', 'pira'),
  ('pipa', 'pisa'),
  ('pipa', 'popa'),
  ('pira', 'gira'),
  ('pira', 'lira'),
  ('pira', 'mira'),
  ('pira', 'para'),
  ('pira', 'pera'),
  ('pira', 'pica'),
  ('pira', 'pina'),
  ('pira', 'pipa'),
  ('pira', 'pisa'),
  ('pira', 'pora'),
  ('pira', 'pura'),
  ('pira', 'tira'),
  ('pira', 'vira'),
  ('pisa', 'pesa'),
  ('pisa', 'pica'),
  ('pisa', 'pina'),
  ('pisa', 'pipa'),
  ('pisa', 'pira'),
  ('pisa', 'piso'),
  ('piso', 'liso'),
  ('piso', 'peso'),
  ('piso', 'pico'),
  ('piso', 'pino'),
  ('piso', 'pisa'),
  ('piso', 'pito'),
  ('piso', 'riso'),
  ('pista', 'lista'),
  ('pista', 'pasta'),
  ('pista', 'pinta'),
  ('pito', 'dito'),
  ('pito', 'oito'),
  ('pito', 'pato'),
  ('pito', 'pico'),
  ('pito', 'pino'),
  ('pito', 'piso'),
  ('pito', 'rito');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('plano', 'piano'),
  ('poa', 'boa'),
  ('poa', 'doa'),
  ('poa', 'moa'),
  ('poa', 'pia'),
  ('poa', 'pos'),
  ('poa', 'pua'),
  ('poa', 'voa'),
  ('pobre', 'cobre'),
  ('pobre', 'nobre'),
  ('poco', 'coco'),
  ('poco', 'pico'),
  ('poco', 'pomo'),
  ('poco', 'toco'),
  ('poda', 'moda'),
  ('poda', 'poma'),
  ('poda', 'popa'),
  ('poda', 'pora'),
  ('poda', 'roda'),
  ('poda', 'soda'),
  ('poda', 'toda'),
  ('poema', 'poeta'),
  ('poeta', 'poema'),
  ('poeta', 'porta'),
  ('pole', 'gole'),
  ('pole', 'mole'),
  ('pole', 'pele'),
  ('pole', 'pose'),
  ('pole', 'pote'),
  ('poma', 'poda'),
  ('poma', 'pomo'),
  ('poma', 'popa'),
  ('poma', 'pora'),
  ('poma', 'puma'),
  ('poma', 'roma'),
  ('pomo', 'como'),
  ('pomo', 'poco'),
  ('pomo', 'poma'),
  ('ponte', 'fonte'),
  ('ponte', 'monte');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('ponte', 'pente'),
  ('ponte', 'ponto'),
  ('ponte', 'poste'),
  ('ponto', 'conto'),
  ('ponto', 'pinto'),
  ('ponto', 'ponte'),
  ('popa', 'copa'),
  ('popa', 'papa'),
  ('popa', 'pipa'),
  ('popa', 'poda'),
  ('popa', 'poma'),
  ('popa', 'pora'),
  ('popa', 'sopa'),
  ('popa', 'topa'),
  ('pora', 'cora'),
  ('pora', 'fora'),
  ('pora', 'hora'),
  ('pora', 'mora'),
  ('pora', 'nora'),
  ('pora', 'para'),
  ('pora', 'pera'),
  ('pora', 'pira'),
  ('pora', 'poda'),
  ('pora', 'poma'),
  ('pora', 'popa'),
  ('pora', 'pura'),
  ('pora', 'tora'),
  ('porca', 'forca'),
  ('porca', 'porco'),
  ('porca', 'porta'),
  ('porco', 'porca'),
  ('porco', 'pouco'),
  ('porta', 'horta'),
  ('porta', 'poeta'),
  ('porta', 'porca'),
  ('porta', 'torta'),
  ('pos', 'poa'),
  ('pose', 'dose'),
  ('pose', 'pole'),
  ('pose', 'pote');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('posse', 'poste'),
  ('posse', 'tosse'),
  ('poste', 'ponte'),
  ('poste', 'posse'),
  ('pote', 'bote'),
  ('pote', 'pole'),
  ('pote', 'pose'),
  ('pouco', 'louco'),
  ('pouco', 'porco'),
  ('poupa', 'roupa'),
  ('praca', 'graca'),
  ('praca', 'praia'),
  ('praca', 'prata'),
  ('praca', 'traca'),
  ('praia', 'praca'),
  ('praia', 'prata'),
  ('prata', 'praca'),
  ('prata', 'praia'),
  ('prata', 'prato'),
  ('prato', 'prata'),
  ('prato', 'prazo'),
  ('prato', 'preto'),
  ('prazo', 'prato'),
  ('preco', 'prego'),
  ('preco', 'preso'),
  ('preco', 'preto'),
  ('prega', 'prego'),
  ('prega', 'presa'),
  ('prego', 'preco'),
  ('prego', 'prega'),
  ('prego', 'preso'),
  ('prego', 'preto'),
  ('presa', 'prega'),
  ('presa', 'preso'),
  ('preso', 'preco'),
  ('preso', 'prego'),
  ('preso', 'presa'),
  ('preso', 'preto'),
  ('preto', 'prato'),
  ('preto', 'preco');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('preto', 'prego'),
  ('preto', 'preso'),
  ('prima', 'primo'),
  ('primo', 'prima'),
  ('pua', 'cua'),
  ('pua', 'dua'),
  ('pua', 'lua'),
  ('pua', 'nua'),
  ('pua', 'pia'),
  ('pua', 'poa'),
  ('pua', 'rua'),
  ('pua', 'sua'),
  ('pua', 'tua'),
  ('pula', 'aula'),
  ('pula', 'mula'),
  ('pula', 'pala'),
  ('pula', 'pulo'),
  ('pula', 'puma'),
  ('pula', 'pura'),
  ('pular', 'puxar'),
  ('pulo', 'pula'),
  ('pulo', 'puro'),
  ('puma', 'poma'),
  ('puma', 'pula'),
  ('puma', 'pura'),
  ('punho', 'pinho'),
  ('pura', 'cura'),
  ('pura', 'para'),
  ('pura', 'pera'),
  ('pura', 'pira'),
  ('pura', 'pora'),
  ('pura', 'pula'),
  ('pura', 'puma'),
  ('pura', 'puro'),
  ('puro', 'duro'),
  ('puro', 'furo'),
  ('puro', 'juro'),
  ('puro', 'muro'),
  ('puro', 'ouro'),
  ('puro', 'pulo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('puro', 'pura'),
  ('puxar', 'pular'),
  ('quadra', 'quadro'),
  ('quadro', 'quadra'),
  ('rabo', 'cabo'),
  ('rabo', 'nabo'),
  ('rabo', 'raio'),
  ('rabo', 'ramo'),
  ('rabo', 'raro'),
  ('rabo', 'raso'),
  ('rabo', 'rato'),
  ('raca', 'caca'),
  ('raca', 'faca'),
  ('raca', 'jaca'),
  ('raca', 'maca'),
  ('raca', 'raia'),
  ('raca', 'rala'),
  ('raca', 'rama'),
  ('raca', 'rapa'),
  ('raca', 'rara'),
  ('raca', 'rica'),
  ('raca', 'roca'),
  ('raca', 'saca'),
  ('raca', 'taca'),
  ('raca', 'vaca'),
  ('rade', 'rede'),
  ('raia', 'gaia'),
  ('raia', 'maia'),
  ('raia', 'raca'),
  ('raia', 'raio'),
  ('raia', 'raiz'),
  ('raia', 'rala'),
  ('raia', 'rama'),
  ('raia', 'rapa'),
  ('raia', 'rara'),
  ('raia', 'reia'),
  ('raia', 'saia'),
  ('raio', 'rabo'),
  ('raio', 'raia'),
  ('raio', 'raiz');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('raio', 'ramo'),
  ('raio', 'raro'),
  ('raio', 'raso'),
  ('raio', 'rato'),
  ('raiz', 'raia'),
  ('raiz', 'raio'),
  ('rala', 'bala'),
  ('rala', 'cala'),
  ('rala', 'fala'),
  ('rala', 'gala'),
  ('rala', 'mala'),
  ('rala', 'pala'),
  ('rala', 'raca'),
  ('rala', 'raia'),
  ('rala', 'rama'),
  ('rala', 'rapa'),
  ('rala', 'rara'),
  ('rala', 'rela'),
  ('rala', 'rola'),
  ('rala', 'sala'),
  ('rala', 'tala'),
  ('rala', 'vala'),
  ('ralar', 'calar'),
  ('ralar', 'falar'),
  ('rama', 'cama'),
  ('rama', 'dama'),
  ('rama', 'fama'),
  ('rama', 'lama'),
  ('rama', 'raca'),
  ('rama', 'raia'),
  ('rama', 'rala'),
  ('rama', 'ramo'),
  ('rama', 'rapa'),
  ('rama', 'rara'),
  ('rama', 'rema'),
  ('rama', 'rima'),
  ('rama', 'roma'),
  ('ramo', 'rabo'),
  ('ramo', 'raio'),
  ('ramo', 'rama');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('ramo', 'raro'),
  ('ramo', 'raso'),
  ('ramo', 'rato'),
  ('ramo', 'remo'),
  ('ramo', 'rumo'),
  ('rapa', 'capa'),
  ('rapa', 'mapa'),
  ('rapa', 'papa'),
  ('rapa', 'raca'),
  ('rapa', 'raia'),
  ('rapa', 'rala'),
  ('rapa', 'rama'),
  ('rapa', 'rara'),
  ('rapa', 'tapa'),
  ('rara', 'cara'),
  ('rara', 'para'),
  ('rara', 'raca'),
  ('rara', 'raia'),
  ('rara', 'rala'),
  ('rara', 'rama'),
  ('rara', 'rapa'),
  ('rara', 'raro'),
  ('rara', 'tara'),
  ('rara', 'vara'),
  ('raro', 'caro'),
  ('raro', 'rabo'),
  ('raro', 'raio'),
  ('raro', 'ramo'),
  ('raro', 'rara'),
  ('raro', 'raso'),
  ('raro', 'rato'),
  ('raso', 'caso'),
  ('raso', 'rabo'),
  ('raso', 'raio'),
  ('raso', 'ramo'),
  ('raso', 'raro'),
  ('raso', 'rato'),
  ('raso', 'riso'),
  ('raso', 'vaso'),
  ('rato', 'fato');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rato', 'gato'),
  ('rato', 'jato'),
  ('rato', 'mato'),
  ('rato', 'pato'),
  ('rato', 'rabo'),
  ('rato', 'raio'),
  ('rato', 'ramo'),
  ('rato', 'raro'),
  ('rato', 'raso'),
  ('rato', 'reto'),
  ('rato', 'rito'),
  ('rato', 'tato'),
  ('re', 'de'),
  ('re', 'fe'),
  ('re', 'le'),
  ('re', 'me'),
  ('re', 'pe'),
  ('re', 'se'),
  ('re', 'te'),
  ('reco', 'rego'),
  ('reco', 'remo'),
  ('reco', 'reto'),
  ('reco', 'rico'),
  ('reco', 'seco'),
  ('rede', 'dede'),
  ('rede', 'pede'),
  ('rede', 'rade'),
  ('rede', 'sede'),
  ('rega', 'lega'),
  ('rega', 'nega'),
  ('rega', 'pega'),
  ('rega', 'rego'),
  ('rega', 'reia'),
  ('rega', 'rela'),
  ('rega', 'rema'),
  ('rega', 'reta'),
  ('rega', 'ruga'),
  ('regar', 'cegar'),
  ('regar', 'pegar'),
  ('regar', 'remar');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rego', 'cego'),
  ('rego', 'reco'),
  ('rego', 'rega'),
  ('rego', 'remo'),
  ('rego', 'reto'),
  ('rei', 'lei'),
  ('rei', 'sei'),
  ('reia', 'ceia'),
  ('reia', 'deia'),
  ('reia', 'feia'),
  ('reia', 'meia'),
  ('reia', 'raia'),
  ('reia', 'rega'),
  ('reia', 'rela'),
  ('reia', 'rema'),
  ('reia', 'reta'),
  ('reia', 'teia'),
  ('rela', 'bela'),
  ('rela', 'cela'),
  ('rela', 'gela'),
  ('rela', 'mela'),
  ('rela', 'nela'),
  ('rela', 'rala'),
  ('rela', 'rega'),
  ('rela', 'reia'),
  ('rela', 'rema'),
  ('rela', 'reta'),
  ('rela', 'rola'),
  ('rela', 'sela'),
  ('rela', 'tela'),
  ('rela', 'vela'),
  ('relva', 'selva'),
  ('rema', 'gema'),
  ('rema', 'lema'),
  ('rema', 'rama'),
  ('rema', 'rega'),
  ('rema', 'reia'),
  ('rema', 'rela'),
  ('rema', 'remo'),
  ('rema', 'reta');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rema', 'rima'),
  ('rema', 'roma'),
  ('rema', 'tema'),
  ('remar', 'regar'),
  ('remo', 'ramo'),
  ('remo', 'reco'),
  ('remo', 'rego'),
  ('remo', 'rema'),
  ('remo', 'reto'),
  ('remo', 'rumo'),
  ('rente', 'dente'),
  ('rente', 'gente'),
  ('rente', 'lente'),
  ('rente', 'pente'),
  ('reta', 'beta'),
  ('reta', 'meta'),
  ('reta', 'neta'),
  ('reta', 'rega'),
  ('reta', 'reia'),
  ('reta', 'rela'),
  ('reta', 'rema'),
  ('reta', 'reto'),
  ('reta', 'rota'),
  ('reta', 'seta'),
  ('reto', 'neto'),
  ('reto', 'rato'),
  ('reto', 'reco'),
  ('reto', 'rego'),
  ('reto', 'remo'),
  ('reto', 'reta'),
  ('reto', 'rito'),
  ('reto', 'teto'),
  ('ria', 'bia'),
  ('ria', 'dia'),
  ('ria', 'jia'),
  ('ria', 'pia'),
  ('ria', 'rim'),
  ('ria', 'rio'),
  ('ria', 'rir'),
  ('ria', 'rua');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('ria', 'tia'),
  ('ria', 'via'),
  ('riba', 'rica'),
  ('riba', 'rima'),
  ('rica', 'bica'),
  ('rica', 'dica'),
  ('rica', 'fica'),
  ('rica', 'mica'),
  ('rica', 'pica'),
  ('rica', 'raca'),
  ('rica', 'riba'),
  ('rica', 'rico'),
  ('rica', 'rima'),
  ('rica', 'roca'),
  ('rico', 'bico'),
  ('rico', 'mico'),
  ('rico', 'pico'),
  ('rico', 'reco'),
  ('rico', 'rica'),
  ('rico', 'riso'),
  ('rico', 'rito'),
  ('rim', 'fim'),
  ('rim', 'mim'),
  ('rim', 'ria'),
  ('rim', 'rio'),
  ('rim', 'rir'),
  ('rim', 'sim'),
  ('rim', 'vim'),
  ('rima', 'cima'),
  ('rima', 'lima'),
  ('rima', 'rama'),
  ('rima', 'rema'),
  ('rima', 'riba'),
  ('rima', 'rica'),
  ('rima', 'roma'),
  ('rinha', 'linha'),
  ('rinha', 'pinha'),
  ('rio', 'fio'),
  ('rio', 'ria'),
  ('rio', 'rim');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rio', 'rir'),
  ('rio', 'tio'),
  ('rir', 'ria'),
  ('rir', 'rim'),
  ('rir', 'rio'),
  ('risco', 'disco'),
  ('riso', 'liso'),
  ('riso', 'piso'),
  ('riso', 'raso'),
  ('riso', 'rico'),
  ('riso', 'rito'),
  ('rito', 'dito'),
  ('rito', 'oito'),
  ('rito', 'pito'),
  ('rito', 'rato'),
  ('rito', 'reto'),
  ('rito', 'rico'),
  ('rito', 'riso'),
  ('roca', 'boca'),
  ('roca', 'foca'),
  ('roca', 'raca'),
  ('roca', 'rica'),
  ('roca', 'roda'),
  ('roca', 'rola'),
  ('roca', 'roma'),
  ('roca', 'rosa'),
  ('roca', 'rota'),
  ('roca', 'roxa'),
  ('roca', 'toca'),
  ('rocha', 'rolha'),
  ('roda', 'moda'),
  ('roda', 'poda'),
  ('roda', 'roca'),
  ('roda', 'rola'),
  ('roda', 'roma'),
  ('roda', 'rosa'),
  ('roda', 'rota'),
  ('roda', 'roxa'),
  ('roda', 'soda'),
  ('roda', 'toda');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rola', 'bola'),
  ('rola', 'cola'),
  ('rola', 'gola'),
  ('rola', 'mola'),
  ('rola', 'rala'),
  ('rola', 'rela'),
  ('rola', 'roca'),
  ('rola', 'roda'),
  ('rola', 'rolo'),
  ('rola', 'roma'),
  ('rola', 'rosa'),
  ('rola', 'rota'),
  ('rola', 'roxa'),
  ('rola', 'sola'),
  ('rolha', 'bolha'),
  ('rolha', 'folha'),
  ('rolha', 'rocha'),
  ('rolo', 'bolo'),
  ('rolo', 'colo'),
  ('rolo', 'rola'),
  ('rolo', 'roxo'),
  ('roma', 'poma'),
  ('roma', 'rama'),
  ('roma', 'rema'),
  ('roma', 'rima'),
  ('roma', 'roca'),
  ('roma', 'roda'),
  ('roma', 'rola'),
  ('roma', 'rosa'),
  ('roma', 'rota'),
  ('roma', 'roxa'),
  ('rosa', 'roca'),
  ('rosa', 'roda'),
  ('rosa', 'rola'),
  ('rosa', 'roma'),
  ('rosa', 'rota'),
  ('rosa', 'roxa'),
  ('rosa', 'tosa'),
  ('rosto', 'gosto'),
  ('rota', 'bota');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('rota', 'gota'),
  ('rota', 'nota'),
  ('rota', 'reta'),
  ('rota', 'roca'),
  ('rota', 'roda'),
  ('rota', 'rola'),
  ('rota', 'roma'),
  ('rota', 'rosa'),
  ('rota', 'roxa'),
  ('rota', 'vota'),
  ('roupa', 'poupa'),
  ('roxa', 'coxa'),
  ('roxa', 'roca'),
  ('roxa', 'roda'),
  ('roxa', 'rola'),
  ('roxa', 'roma'),
  ('roxa', 'rosa'),
  ('roxa', 'rota'),
  ('roxa', 'roxo'),
  ('roxo', 'rolo'),
  ('roxo', 'roxa'),
  ('rua', 'cua'),
  ('rua', 'dua'),
  ('rua', 'lua'),
  ('rua', 'nua'),
  ('rua', 'pua'),
  ('rua', 'ria'),
  ('rua', 'sua'),
  ('rua', 'tua'),
  ('ruas', 'duas'),
  ('ruga', 'fuga'),
  ('ruga', 'rega'),
  ('rumo', 'ramo'),
  ('rumo', 'remo'),
  ('sabao', 'salao'),
  ('saber', 'caber'),
  ('saber', 'sabor'),
  ('sabor', 'saber'),
  ('saca', 'caca'),
  ('saca', 'faca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('saca', 'jaca'),
  ('saca', 'maca'),
  ('saca', 'raca'),
  ('saca', 'saco'),
  ('saca', 'saia'),
  ('saca', 'sala'),
  ('saca', 'seca'),
  ('saca', 'taca'),
  ('saca', 'vaca'),
  ('saco', 'maco'),
  ('saco', 'saca'),
  ('saco', 'sapo'),
  ('saco', 'seco'),
  ('saco', 'suco'),
  ('saco', 'taco'),
  ('saia', 'gaia'),
  ('saia', 'maia'),
  ('saia', 'raia'),
  ('saia', 'saca'),
  ('saia', 'sair'),
  ('saia', 'sala'),
  ('sair', 'cair'),
  ('sair', 'saia'),
  ('sal', 'cal'),
  ('sal', 'mal'),
  ('sal', 'sol'),
  ('sala', 'bala'),
  ('sala', 'cala'),
  ('sala', 'fala'),
  ('sala', 'gala'),
  ('sala', 'mala'),
  ('sala', 'pala'),
  ('sala', 'rala'),
  ('sala', 'saca'),
  ('sala', 'saia'),
  ('sala', 'sela'),
  ('sala', 'sola'),
  ('sala', 'tala'),
  ('sala', 'vala'),
  ('salao', 'sabao');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('salao', 'salto'),
  ('salto', 'salao'),
  ('salto', 'santo'),
  ('sangue', 'mangue'),
  ('santo', 'canto'),
  ('santo', 'salto'),
  ('sapo', 'saco'),
  ('sarda', 'farda'),
  ('se', 'de'),
  ('se', 'fe'),
  ('se', 'le'),
  ('se', 'me'),
  ('se', 'pe'),
  ('se', 're'),
  ('se', 'so'),
  ('se', 'te'),
  ('seca', 'jeca'),
  ('seca', 'peca'),
  ('seca', 'saca'),
  ('seca', 'seco'),
  ('seca', 'seda'),
  ('seca', 'sela'),
  ('seca', 'sena'),
  ('seca', 'seta'),
  ('seca', 'teca'),
  ('seco', 'reco'),
  ('seco', 'saco'),
  ('seco', 'seca'),
  ('seco', 'selo'),
  ('seco', 'suco'),
  ('seda', 'seca'),
  ('seda', 'sede'),
  ('seda', 'sela'),
  ('seda', 'sena'),
  ('seda', 'seta'),
  ('seda', 'soda'),
  ('sede', 'dede'),
  ('sede', 'pede'),
  ('sede', 'rede'),
  ('sede', 'seda');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('sede', 'sete'),
  ('sei', 'lei'),
  ('sei', 'rei'),
  ('sela', 'bela'),
  ('sela', 'cela'),
  ('sela', 'gela'),
  ('sela', 'mela'),
  ('sela', 'nela'),
  ('sela', 'rela'),
  ('sela', 'sala'),
  ('sela', 'seca'),
  ('sela', 'seda'),
  ('sela', 'selo'),
  ('sela', 'sena'),
  ('sela', 'seta'),
  ('sela', 'sola'),
  ('sela', 'tela'),
  ('sela', 'vela'),
  ('selo', 'belo'),
  ('selo', 'gelo'),
  ('selo', 'seco'),
  ('selo', 'sela'),
  ('selo', 'velo'),
  ('selva', 'relva'),
  ('selva', 'silva'),
  ('sena', 'cena'),
  ('sena', 'pena'),
  ('sena', 'seca'),
  ('sena', 'seda'),
  ('sena', 'sela'),
  ('sena', 'seta'),
  ('sena', 'vena'),
  ('senha', 'lenha'),
  ('serra', 'terra'),
  ('seta', 'beta'),
  ('seta', 'meta'),
  ('seta', 'neta'),
  ('seta', 'reta'),
  ('seta', 'seca'),
  ('seta', 'seda');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('seta', 'sela'),
  ('seta', 'sena'),
  ('seta', 'sete'),
  ('sete', 'sede'),
  ('sete', 'seta'),
  ('silva', 'selva'),
  ('sim', 'fim'),
  ('sim', 'mim'),
  ('sim', 'rim'),
  ('sim', 'vim'),
  ('sino', 'fino'),
  ('sino', 'nino'),
  ('sino', 'pino'),
  ('sino', 'sono'),
  ('so', 'do'),
  ('so', 'lo'),
  ('so', 'no'),
  ('so', 'se'),
  ('soar', 'voar'),
  ('sobra', 'cobra'),
  ('sobra', 'dobra'),
  ('sobra', 'sogra'),
  ('soda', 'moda'),
  ('soda', 'poda'),
  ('soda', 'roda'),
  ('soda', 'seda'),
  ('soda', 'sofa'),
  ('soda', 'sola'),
  ('soda', 'sopa'),
  ('soda', 'toda'),
  ('sofa', 'soda'),
  ('sofa', 'sola'),
  ('sofa', 'sopa'),
  ('sogra', 'sobra'),
  ('sogra', 'sogro'),
  ('sogro', 'sogra'),
  ('sogro', 'sopro'),
  ('sol', 'gol'),
  ('sol', 'sal'),
  ('sol', 'sou');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('sola', 'bola'),
  ('sola', 'cola'),
  ('sola', 'gola'),
  ('sola', 'mola'),
  ('sola', 'rola'),
  ('sola', 'sala'),
  ('sola', 'sela'),
  ('sola', 'soda'),
  ('sola', 'sofa'),
  ('sola', 'sopa'),
  ('soltar', 'voltar'),
  ('sono', 'dono'),
  ('sono', 'mono'),
  ('sono', 'sino'),
  ('sono', 'tono'),
  ('sopa', 'copa'),
  ('sopa', 'popa'),
  ('sopa', 'soda'),
  ('sopa', 'sofa'),
  ('sopa', 'sola'),
  ('sopa', 'topa'),
  ('sopro', 'sogro'),
  ('sorte', 'corte'),
  ('sorte', 'forte'),
  ('sorte', 'norte'),
  ('sou', 'sol'),
  ('sou', 'vou'),
  ('sua', 'cua'),
  ('sua', 'dua'),
  ('sua', 'lua'),
  ('sua', 'nua'),
  ('sua', 'pua'),
  ('sua', 'rua'),
  ('sua', 'tua'),
  ('subir', 'sumir'),
  ('suco', 'saco'),
  ('suco', 'seco'),
  ('suco', 'sujo'),
  ('sujo', 'suco'),
  ('sumir', 'subir');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('susto', 'justo'),
  ('tabu', 'tatu'),
  ('taca', 'caca'),
  ('taca', 'faca'),
  ('taca', 'jaca'),
  ('taca', 'maca'),
  ('taca', 'raca'),
  ('taca', 'saca'),
  ('taca', 'taco'),
  ('taca', 'tala'),
  ('taca', 'tapa'),
  ('taca', 'tara'),
  ('taca', 'teca'),
  ('taca', 'toca'),
  ('taca', 'vaca'),
  ('tacho', 'cacho'),
  ('taco', 'maco'),
  ('taco', 'saco'),
  ('taco', 'taca'),
  ('taco', 'talo'),
  ('taco', 'tato'),
  ('taco', 'toco'),
  ('tala', 'bala'),
  ('tala', 'cala'),
  ('tala', 'fala'),
  ('tala', 'gala'),
  ('tala', 'mala'),
  ('tala', 'pala'),
  ('tala', 'rala'),
  ('tala', 'sala'),
  ('tala', 'taca'),
  ('tala', 'talo'),
  ('tala', 'tapa'),
  ('tala', 'tara'),
  ('tala', 'tela'),
  ('tala', 'vala'),
  ('talco', 'palco'),
  ('talo', 'calo'),
  ('talo', 'galo'),
  ('talo', 'taco');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('talo', 'tala'),
  ('talo', 'tato'),
  ('tao', 'cao'),
  ('tao', 'mao'),
  ('tao', 'nao'),
  ('tao', 'pao'),
  ('tao', 'tio'),
  ('tapa', 'capa'),
  ('tapa', 'mapa'),
  ('tapa', 'papa'),
  ('tapa', 'rapa'),
  ('tapa', 'taca'),
  ('tapa', 'tala'),
  ('tapa', 'tara'),
  ('tapa', 'topa'),
  ('tara', 'cara'),
  ('tara', 'para'),
  ('tara', 'rara'),
  ('tara', 'taca'),
  ('tara', 'tala'),
  ('tara', 'tapa'),
  ('tara', 'tira'),
  ('tara', 'tora'),
  ('tara', 'vara'),
  ('tato', 'fato'),
  ('tato', 'gato'),
  ('tato', 'jato'),
  ('tato', 'mato'),
  ('tato', 'pato'),
  ('tato', 'rato'),
  ('tato', 'taco'),
  ('tato', 'talo'),
  ('tato', 'tatu'),
  ('tato', 'teto'),
  ('tatu', 'tabu'),
  ('tatu', 'tato'),
  ('te', 'de'),
  ('te', 'fe'),
  ('te', 'le'),
  ('te', 'me');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('te', 'pe'),
  ('te', 're'),
  ('te', 'se'),
  ('teca', 'jeca'),
  ('teca', 'peca'),
  ('teca', 'seca'),
  ('teca', 'taca'),
  ('teca', 'teia'),
  ('teca', 'tela'),
  ('teca', 'tema'),
  ('teca', 'toca'),
  ('teia', 'ceia'),
  ('teia', 'deia'),
  ('teia', 'feia'),
  ('teia', 'meia'),
  ('teia', 'reia'),
  ('teia', 'teca'),
  ('teia', 'tela'),
  ('teia', 'tema'),
  ('tela', 'bela'),
  ('tela', 'cela'),
  ('tela', 'gela'),
  ('tela', 'mela'),
  ('tela', 'nela'),
  ('tela', 'rela'),
  ('tela', 'sela'),
  ('tela', 'tala'),
  ('tela', 'teca'),
  ('tela', 'teia'),
  ('tela', 'tema'),
  ('tela', 'vela'),
  ('tem', 'cem'),
  ('tem', 'teu'),
  ('tem', 'tom'),
  ('tema', 'gema'),
  ('tema', 'lema'),
  ('tema', 'rema'),
  ('tema', 'teca'),
  ('tema', 'teia'),
  ('tema', 'tela');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('tema', 'teme'),
  ('teme', 'leme'),
  ('teme', 'tema'),
  ('teme', 'time'),
  ('tenda', 'venda'),
  ('terra', 'serra'),
  ('teto', 'neto'),
  ('teto', 'reto'),
  ('teto', 'tato'),
  ('teu', 'ceu'),
  ('teu', 'meu'),
  ('teu', 'tem'),
  ('tia', 'bia'),
  ('tia', 'dia'),
  ('tia', 'jia'),
  ('tia', 'pia'),
  ('tia', 'ria'),
  ('tia', 'tio'),
  ('tia', 'tua'),
  ('tia', 'via'),
  ('time', 'teme'),
  ('time', 'vime'),
  ('tina', 'mina'),
  ('tina', 'nina'),
  ('tina', 'pina'),
  ('tina', 'tira'),
  ('tina', 'tona'),
  ('tina', 'tuna'),
  ('tinta', 'cinta'),
  ('tinta', 'pinta'),
  ('tio', 'fio'),
  ('tio', 'rio'),
  ('tio', 'tao'),
  ('tio', 'tia'),
  ('tipo', 'tiro'),
  ('tipo', 'topo'),
  ('tira', 'gira'),
  ('tira', 'lira'),
  ('tira', 'mira'),
  ('tira', 'pira');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('tira', 'tara'),
  ('tira', 'tina'),
  ('tira', 'tiro'),
  ('tira', 'tora'),
  ('tira', 'vira'),
  ('tirar', 'girar'),
  ('tirar', 'mirar'),
  ('tirar', 'virar'),
  ('tiro', 'giro'),
  ('tiro', 'tipo'),
  ('tiro', 'tira'),
  ('tiro', 'toro'),
  ('toca', 'boca'),
  ('toca', 'foca'),
  ('toca', 'roca'),
  ('toca', 'taca'),
  ('toca', 'teca'),
  ('toca', 'toco'),
  ('toca', 'toda'),
  ('toca', 'toga'),
  ('toca', 'tona'),
  ('toca', 'topa'),
  ('toca', 'tora'),
  ('toca', 'tosa'),
  ('toco', 'coco'),
  ('toco', 'poco'),
  ('toco', 'taco'),
  ('toco', 'toca'),
  ('toco', 'todo'),
  ('toco', 'tono'),
  ('toco', 'topo'),
  ('toco', 'toro'),
  ('toda', 'moda'),
  ('toda', 'poda'),
  ('toda', 'roda'),
  ('toda', 'soda'),
  ('toda', 'toca'),
  ('toda', 'todo'),
  ('toda', 'toga'),
  ('toda', 'tona');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('toda', 'topa'),
  ('toda', 'tora'),
  ('toda', 'tosa'),
  ('todo', 'toco'),
  ('todo', 'toda'),
  ('todo', 'tono'),
  ('todo', 'topo'),
  ('todo', 'toro'),
  ('todo', 'tudo'),
  ('toga', 'ioga'),
  ('toga', 'joga'),
  ('toga', 'toca'),
  ('toga', 'toda'),
  ('toga', 'tona'),
  ('toga', 'topa'),
  ('toga', 'tora'),
  ('toga', 'tosa'),
  ('tom', 'bom'),
  ('tom', 'tem'),
  ('tona', 'dona'),
  ('tona', 'lona'),
  ('tona', 'tina'),
  ('tona', 'toca'),
  ('tona', 'toda'),
  ('tona', 'toga'),
  ('tona', 'tono'),
  ('tona', 'topa'),
  ('tona', 'tora'),
  ('tona', 'tosa'),
  ('tona', 'tuna'),
  ('tona', 'zona'),
  ('tonel', 'tunel'),
  ('tono', 'dono'),
  ('tono', 'mono'),
  ('tono', 'sono'),
  ('tono', 'toco'),
  ('tono', 'todo'),
  ('tono', 'tona'),
  ('tono', 'topo'),
  ('tono', 'toro');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('topa', 'copa'),
  ('topa', 'popa'),
  ('topa', 'sopa'),
  ('topa', 'tapa'),
  ('topa', 'toca'),
  ('topa', 'toda'),
  ('topa', 'toga'),
  ('topa', 'tona'),
  ('topa', 'topo'),
  ('topa', 'tora'),
  ('topa', 'tosa'),
  ('topo', 'copo'),
  ('topo', 'tipo'),
  ('topo', 'toco'),
  ('topo', 'todo'),
  ('topo', 'tono'),
  ('topo', 'topa'),
  ('topo', 'toro'),
  ('tora', 'cora'),
  ('tora', 'fora'),
  ('tora', 'hora'),
  ('tora', 'mora'),
  ('tora', 'nora'),
  ('tora', 'pora'),
  ('tora', 'tara'),
  ('tora', 'tira'),
  ('tora', 'toca'),
  ('tora', 'toda'),
  ('tora', 'toga'),
  ('tora', 'tona'),
  ('tora', 'topa'),
  ('tora', 'toro'),
  ('tora', 'tosa'),
  ('tordo', 'gordo'),
  ('tordo', 'torto'),
  ('toro', 'tiro'),
  ('toro', 'toco'),
  ('toro', 'todo'),
  ('toro', 'tono'),
  ('toro', 'topo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('toro', 'tora'),
  ('torre', 'corre'),
  ('torta', 'horta'),
  ('torta', 'porta'),
  ('torta', 'torto'),
  ('torto', 'tordo'),
  ('torto', 'torta'),
  ('tosa', 'rosa'),
  ('tosa', 'toca'),
  ('tosa', 'toda'),
  ('tosa', 'toga'),
  ('tosa', 'tona'),
  ('tosa', 'topa'),
  ('tosa', 'tora'),
  ('tosse', 'posse'),
  ('touro', 'louro'),
  ('traca', 'graca'),
  ('traca', 'praca'),
  ('traca', 'troca'),
  ('trago', 'trigo'),
  ('trave', 'grave'),
  ('trem', 'tres'),
  ('treno', 'trevo'),
  ('treno', 'trono'),
  ('tres', 'trem'),
  ('trevo', 'treno'),
  ('tribo', 'trigo'),
  ('trigo', 'trago'),
  ('trigo', 'tribo'),
  ('tripa', 'tropa'),
  ('troca', 'broca'),
  ('troca', 'traca'),
  ('troca', 'troco'),
  ('troca', 'tropa'),
  ('troco', 'troca'),
  ('troco', 'trono'),
  ('trono', 'treno'),
  ('trono', 'troco'),
  ('tropa', 'tripa'),
  ('tropa', 'troca');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('tua', 'cua'),
  ('tua', 'dua'),
  ('tua', 'lua'),
  ('tua', 'nua'),
  ('tua', 'pua'),
  ('tua', 'rua'),
  ('tua', 'sua'),
  ('tua', 'tia'),
  ('tuba', 'cuba'),
  ('tuba', 'fuba'),
  ('tuba', 'juba'),
  ('tuba', 'tubo'),
  ('tuba', 'tuna'),
  ('tubo', 'cubo'),
  ('tubo', 'tuba'),
  ('tubo', 'tudo'),
  ('tudo', 'mudo'),
  ('tudo', 'todo'),
  ('tudo', 'tubo'),
  ('tuna', 'duna'),
  ('tuna', 'tina'),
  ('tuna', 'tona'),
  ('tuna', 'tuba'),
  ('tunel', 'tonel'),
  ('ufa', 'uva'),
  ('uva', 'ufa'),
  ('vaca', 'caca'),
  ('vaca', 'faca'),
  ('vaca', 'jaca'),
  ('vaca', 'maca'),
  ('vaca', 'raca'),
  ('vaca', 'saca'),
  ('vaca', 'taca'),
  ('vaca', 'vaga'),
  ('vaca', 'vala'),
  ('vaca', 'vara'),
  ('vaga', 'caga'),
  ('vaga', 'paga'),
  ('vaga', 'vaca'),
  ('vaga', 'vago');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('vaga', 'vala'),
  ('vaga', 'vara'),
  ('vagao', 'vagar'),
  ('vagar', 'pagar'),
  ('vagar', 'vagao'),
  ('vago', 'lago'),
  ('vago', 'mago'),
  ('vago', 'pago'),
  ('vago', 'vaga'),
  ('vago', 'vaso'),
  ('vala', 'bala'),
  ('vala', 'cala'),
  ('vala', 'fala'),
  ('vala', 'gala'),
  ('vala', 'mala'),
  ('vala', 'pala'),
  ('vala', 'rala'),
  ('vala', 'sala'),
  ('vala', 'tala'),
  ('vala', 'vaca'),
  ('vala', 'vaga'),
  ('vala', 'vale'),
  ('vala', 'vara'),
  ('vala', 'vela'),
  ('vala', 'vila'),
  ('vale', 'vala'),
  ('valor', 'calor'),
  ('valor', 'vapor'),
  ('vapor', 'valor'),
  ('vara', 'cara'),
  ('vara', 'para'),
  ('vara', 'rara'),
  ('vara', 'tara'),
  ('vara', 'vaca'),
  ('vara', 'vaga'),
  ('vara', 'vala'),
  ('vara', 'vera'),
  ('vara', 'vira'),
  ('vario', 'vazio'),
  ('vaso', 'caso');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('vaso', 'raso'),
  ('vaso', 'vago'),
  ('vazio', 'vario'),
  ('vela', 'bela'),
  ('vela', 'cela'),
  ('vela', 'gela'),
  ('vela', 'mela'),
  ('vela', 'nela'),
  ('vela', 'rela'),
  ('vela', 'sela'),
  ('vela', 'tela'),
  ('vela', 'vala'),
  ('vela', 'velo'),
  ('vela', 'vena'),
  ('vela', 'vera'),
  ('vela', 'vila'),
  ('velo', 'belo'),
  ('velo', 'gelo'),
  ('velo', 'selo'),
  ('velo', 'vela'),
  ('vena', 'cena'),
  ('vena', 'pena'),
  ('vena', 'sena'),
  ('vena', 'vela'),
  ('vena', 'vera'),
  ('venda', 'tenda'),
  ('vento', 'lento'),
  ('ver', 'vez'),
  ('vera', 'pera'),
  ('vera', 'vara'),
  ('vera', 'vela'),
  ('vera', 'vena'),
  ('vera', 'vira'),
  ('verde', 'verme'),
  ('verme', 'verde'),
  ('vez', 'ver'),
  ('via', 'bia'),
  ('via', 'dia'),
  ('via', 'jia'),
  ('via', 'pia');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('via', 'ria'),
  ('via', 'tia'),
  ('via', 'vim'),
  ('via', 'voa'),
  ('vida', 'lida'),
  ('vida', 'vila'),
  ('vida', 'vira'),
  ('vida', 'viva'),
  ('vila', 'fila'),
  ('vila', 'mila'),
  ('vila', 'vala'),
  ('vila', 'vela'),
  ('vila', 'vida'),
  ('vila', 'vira'),
  ('vila', 'viva'),
  ('vim', 'fim'),
  ('vim', 'mim'),
  ('vim', 'rim'),
  ('vim', 'sim'),
  ('vim', 'via'),
  ('vime', 'time'),
  ('vinho', 'ninho'),
  ('vinho', 'pinho'),
  ('vira', 'gira'),
  ('vira', 'lira'),
  ('vira', 'mira'),
  ('vira', 'pira'),
  ('vira', 'tira'),
  ('vira', 'vara'),
  ('vira', 'vera'),
  ('vira', 'vida'),
  ('vira', 'vila'),
  ('vira', 'viva'),
  ('virar', 'girar'),
  ('virar', 'mirar'),
  ('virar', 'tirar'),
  ('viva', 'vida'),
  ('viva', 'vila'),
  ('viva', 'vira'),
  ('viva', 'vivo');
INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES
  ('vivo', 'viva'),
  ('vivo', 'vovo'),
  ('voa', 'boa'),
  ('voa', 'doa'),
  ('voa', 'moa'),
  ('voa', 'poa'),
  ('voa', 'via'),
  ('voa', 'voo'),
  ('voa', 'vou'),
  ('voar', 'soar'),
  ('voce', 'doce'),
  ('voltar', 'soltar'),
  ('voo', 'moo'),
  ('voo', 'voa'),
  ('voo', 'vou'),
  ('vota', 'bota'),
  ('vota', 'gota'),
  ('vota', 'nota'),
  ('vota', 'rota'),
  ('vota', 'voto'),
  ('voto', 'foto'),
  ('voto', 'moto'),
  ('voto', 'vota'),
  ('voto', 'vovo'),
  ('vou', 'sou'),
  ('vou', 'voa'),
  ('vou', 'voo'),
  ('vovo', 'novo'),
  ('vovo', 'vivo'),
  ('vovo', 'voto'),
  ('zinco', 'cinco'),
  ('zona', 'dona'),
  ('zona', 'lona'),
  ('zona', 'tona');
