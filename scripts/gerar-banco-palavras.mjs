// scripts/gerar-banco-palavras.mjs
//
// Gerador do banco de dados dos jogos "Fabrica de Palavras" e "Troca-Letra".
//
// Le o banco curado (scripts/banco-palavras.mjs) e PRODUZ, de forma
// deterministica:
//   (a) Fabrica: ~30-50 "montes" de 6-9 letras, cada um com a LISTA FECHADA de
//       palavras do banco que podem ser montadas usando somente aquelas letras
//       (respeitando a multiplicidade de cada letra);
//   (b) Troca-Letra: o grafo de vizinhanca (aresta entre duas palavras de mesmo
//       tamanho que diferem em EXATAMENTE uma posicao) e as palavras iniciais,
//       escolhidas de modo que cada no da cadeia tenha ao menos um vizinho
//       (sempre ha uma saida em cada passo).
//
// Saidas:
//   supabase/seed-data/fabrica-troca-letra.json  (fonte revisavel)
//   supabase/migrations/20261008000000_fabrica_troca_letra.sql  (autossuficiente)
//
// Re-executar (a partir da raiz do repo):
//   node scripts/gerar-banco-palavras.mjs
//
// O deploy NAO depende deste script: o .sql gerado e autossuficiente e deve ser
// aplicado MANUALMENTE no Supabase (SQL Editor), como as demais migrations.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANCO_PALAVRAS } from './banco-palavras.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');

// ----------------------------------------------------------------------------
// Helpers puros (reusados pelos testes)
// ----------------------------------------------------------------------------

export function stripAccents(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Normaliza para a forma de jogo: minuscula, sem acento, somente a-z.
export function sanitize(word) {
  return stripAccents(String(word).toLowerCase()).replace(/[^a-z]/g, '');
}

// Conta as letras de uma palavra -> { a: 2, c: 1, ... }
export function letterCount(word) {
  const m = {};
  for (const ch of word) m[ch] = (m[ch] ?? 0) + 1;
  return m;
}

// true se `word` pode ser formada usando apenas as letras disponiveis em
// `letters`, respeitando a multiplicidade (quantidade) de cada letra.
export function canFormWord(letters, word) {
  const avail = letterCount(letters);
  const need = letterCount(word);
  for (const ch of Object.keys(need)) {
    if ((avail[ch] ?? 0) < need[ch]) return false;
  }
  return true;
}

// true sse a e b tem o mesmo tamanho e diferem em EXATAMENTE uma posicao.
export function oneLetterSwap(a, b) {
  if (a.length !== b.length) return false;
  if (a === b) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
    if (diff > 1) return false;
  }
  return diff === 1;
}

// ----------------------------------------------------------------------------
// 1) Banco curado -> lista limpa, unica, ordenada
// ----------------------------------------------------------------------------

export function buildWordBank(raw) {
  const set = new Set();
  for (const w of raw) {
    const s = sanitize(w);
    if (s.length >= 2) set.add(s);
  }
  return Array.from(set).sort();
}

// ----------------------------------------------------------------------------
// 2) Grafo de vizinhanca (troca de exatamente uma letra)
// ----------------------------------------------------------------------------

export function buildNeighborGraph(words) {
  // Agrupa por tamanho e, dentro de cada tamanho, por "padrao" com um coringa
  // em cada posicao, para achar vizinhos em tempo quase linear.
  const graph = new Map();
  for (const w of words) graph.set(w, new Set());

  const byLen = new Map();
  for (const w of words) {
    if (!byLen.has(w.length)) byLen.set(w.length, []);
    byLen.get(w.length).push(w);
  }

  for (const [, group] of byLen) {
    const buckets = new Map(); // padrao -> [palavras]
    for (const w of group) {
      for (let i = 0; i < w.length; i++) {
        const pattern = i + ':' + w.slice(0, i) + '*' + w.slice(i + 1);
        if (!buckets.has(pattern)) buckets.set(pattern, []);
        buckets.get(pattern).push(w);
      }
    }
    for (const [, list] of buckets) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          // mesmo padrao e tamanho => diferem em exatamente uma posicao
          graph.get(list[i]).add(list[j]);
          graph.get(list[j]).add(list[i]);
        }
      }
    }
  }

  // Converte para listas ordenadas
  const out = {};
  for (const [w, set] of graph) {
    const arr = Array.from(set).sort();
    if (arr.length) out[w] = arr;
  }
  return out;
}

// Comprimento do maior caminho SIMPLES (sem repetir palavras) que comeca em
// `start`, limitado a `cap` nos. Cada passo de um caminho simples usa um vizinho
// ainda nao visitado, logo representa uma "saida" real naquele ponto da cadeia.
// Retornar k >= alvo prova que existe uma rota em que ha saida a cada passo ate
// atingir o alvo. Busca em profundidade com corte assim que `cap` e atingido.
export function longestSimplePath(graph, start, cap = 6) {
  let best = 1;
  const visited = new Set([start]);
  const dfs = (node, depth) => {
    if (depth > best) best = depth;
    if (depth >= cap) return; // nao precisamos ir alem do teto
    for (const next of graph[node] ?? []) {
      if (visited.has(next)) continue;
      visited.add(next);
      dfs(next, depth + 1);
      visited.delete(next);
    }
  };
  dfs(start, 1);
  return best;
}

// Alvo de cadeia para uma palavra inicial: o maior comprimento de caminho
// simples ALCANCAVEL (limitado ao tamanho da palavra e ao teto), com piso 2.
// Assim "atingir tamanho_alvo" e sempre possivel por ALGUMA rota e o alvo nunca
// pede mais elos do que o grafo comprovadamente oferece.
export function targetForStart(graph, start, cap = 6) {
  const reach = longestSimplePath(graph, start, cap);
  return Math.max(2, Math.min(start.length, reach));
}

// Seleciona palavras iniciais de Troca-Letra: palavras com vizinhos, preferindo
// tamanhos 4 e 5 (mais faciis para alfabetizacao) e componentes com folego.
// Cada inicial vem com um `tamanhoAlvo` COMPROVADAMENTE alcancavel por um
// caminho simples (ha saida a cada passo ate o alvo). Descarta inicios cujo
// alvo alcancavel seja < 3 (cadeia curta demais para a brincadeira).
export function selectStartingWords(graph, limit = 24) {
  const candidates = Object.keys(graph)
    .filter((w) => (w.length === 4 || w.length === 5) && graph[w].length >= 2)
    .map((w) => ({ palavra: w, tamanhoAlvo: targetForStart(graph, w) }))
    .filter((c) => c.tamanhoAlvo >= 3);
  candidates.sort((a, b) => {
    // mais vizinhos primeiro; desempate alfabetico
    const d = graph[b.palavra].length - graph[a.palavra].length;
    return d !== 0 ? d : a.palavra < b.palavra ? -1 : 1;
  });
  return candidates
    .slice(0, limit)
    .sort((a, b) => (a.palavra < b.palavra ? -1 : 1));
}

// ----------------------------------------------------------------------------
// 3) Montes da Fabrica (6-9 letras) com lista fechada
// ----------------------------------------------------------------------------

// Gera montes a partir das proprias palavras do banco (6-9 letras): usa as
// letras da palavra-semente como monte e coleta TODAS as palavras do banco
// formaveis com essas letras. Mantem montes com lista fechada robusta (>= 3).
export function buildMontes(words, { min = 6, max = 9, target = 40, minWords = 3 } = {}) {
  const seeds = words.filter((w) => w.length >= min && w.length <= max);
  const montes = [];
  const usedLetterKeys = new Set();

  for (const seed of seeds) {
    const letters = seed; // o monte sao as letras da palavra-semente
    const key = Array.from(letters).sort().join('');
    if (usedLetterKeys.has(key)) continue;

    const closed = words.filter(
      (w) => w.length >= 3 && w.length <= letters.length && canFormWord(letters, w)
    );
    if (closed.length < minWords) continue;

    usedLetterKeys.add(key);
    montes.push({
      letras: letters,
      rotulo: seed,
      palavras: closed.sort(),
    });
  }

  // ordena por riqueza (mais palavras primeiro) e limita a `target`
  montes.sort((a, b) => b.palavras.length - a.palavras.length || (a.letras < b.letras ? -1 : 1));
  return montes.slice(0, target).sort((a, b) => (a.letras < b.letras ? -1 : 1));
}

// ----------------------------------------------------------------------------
// 4) Emissao de SQL
// ----------------------------------------------------------------------------

function sqlStr(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function buildSql({ words, montes, startingWords, graph }) {
  const L = [];
  L.push('-- supabase/migrations/20261008000000_fabrica_troca_letra.sql');
  L.push('-- Aplicar manualmente no Supabase (SQL Editor). Nao roda automaticamente.');
  L.push('--');
  L.push('-- GERADO por scripts/gerar-banco-palavras.mjs (node scripts/gerar-banco-palavras.mjs).');
  L.push('-- NAO editar a mao: re-rodar o gerador. O SQL abaixo e autossuficiente');
  L.push('-- (o deploy nao depende do gerador).');
  L.push('--');
  L.push('-- Cria as tabelas de conteudo dos jogos "Fabrica de Palavras" e');
  L.push('-- "Troca-Letra", com RLS no padrao do projeto (leitura publica para');
  L.push('-- anon+authenticated; escrita apenas para usuario_autorizado/usuario_admin),');
  L.push('-- libera os novos game_type e insere as linhas em games, alem de semear');
  L.push('-- o banco curado de palavras, os montes e o grafo de vizinhanca.');
  L.push('');

  // ---- Tabelas + RLS ----
  const tables = [
    {
      name: 'palavras',
      create: `CREATE TABLE IF NOT EXISTS palavras (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word       TEXT NOT NULL,
  length     INT,
  created_at TIMESTAMPTZ DEFAULT now()
);`,
    },
    {
      name: 'fabrica_montes',
      create: `CREATE TABLE IF NOT EXISTS fabrica_montes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  letras     TEXT NOT NULL,
  rotulo     TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);`,
    },
    {
      name: 'fabrica_monte_palavras',
      create: `CREATE TABLE IF NOT EXISTS fabrica_monte_palavras (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monte_id UUID REFERENCES fabrica_montes(id) ON DELETE CASCADE,
  word     TEXT NOT NULL
);`,
    },
    {
      name: 'troca_letra_cadeias',
      create: `CREATE TABLE IF NOT EXISTS troca_letra_cadeias (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  palavra_inicial TEXT NOT NULL,
  tamanho_alvo   INT NOT NULL DEFAULT 5,
  created_at     TIMESTAMPTZ DEFAULT now()
);`,
    },
    {
      name: 'troca_letra_vizinhancas',
      create: `CREATE TABLE IF NOT EXISTS troca_letra_vizinhancas (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  palavra TEXT NOT NULL,
  vizinha TEXT NOT NULL
);`,
    },
  ];

  for (const t of tables) {
    L.push(`-- ${t.name}`);
    L.push(t.create);
    L.push(`ALTER TABLE ${t.name} ENABLE ROW LEVEL SECURITY;`);
    L.push('');
    L.push(`DROP POLICY IF EXISTS "select_${t.name}" ON ${t.name};`);
    L.push(`CREATE POLICY "select_${t.name}" ON ${t.name}`);
    L.push('  FOR SELECT TO anon, authenticated USING (true);');
    L.push('');
    L.push(`DROP POLICY IF EXISTS "write_${t.name}_authorized" ON ${t.name};`);
    L.push(`CREATE POLICY "write_${t.name}_authorized" ON ${t.name}`);
    L.push('  FOR ALL TO authenticated');
    L.push("  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')))");
    L.push("  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin')));");
    L.push('');
  }

  // ---- Indices ----
  L.push('-- Indices de apoio');
  L.push('CREATE INDEX IF NOT EXISTS idx_fabrica_monte_palavras_monte ON fabrica_monte_palavras(monte_id);');
  L.push('CREATE INDEX IF NOT EXISTS idx_troca_letra_vizinhancas_palavra ON troca_letra_vizinhancas(palavra);');
  L.push('CREATE INDEX IF NOT EXISTS idx_palavras_length ON palavras(length);');
  L.push('');

  // ---- game_type + seed de games ----
  L.push('-- Libera os novos game_type (recria a CHECK com a lista completa)');
  L.push('ALTER TABLE games DROP CONSTRAINT IF EXISTS games_game_type_check;');
  L.push('ALTER TABLE games ADD CONSTRAINT games_game_type_check');
  L.push('  CHECK (game_type IN (');
  const types = [
    'texto_lacunado', 'texto_fatiado', 'fatiado_lacunado', 'lotoleitura_vogais',
    'lotoleitura_consoantes', 'lotoleitura_completa', 'forca', 'memoria_lotoleitura',
    'fabrica_palavras', 'troca_letra',
  ];
  L.push(types.map((t) => `    ${sqlStr(t)}`).join(',\n'));
  L.push('  ));');
  L.push('');
  L.push('INSERT INTO games (title, slug, description, subject_id, game_type) VALUES');
  L.push("  ('Fabrica de Palavras', 'fabrica-de-palavras', 'Toque nas letras do monte para montar palavras na bandeja e descubra todas as palavras escondidas!',");
  L.push("    (SELECT id FROM subjects WHERE slug = 'portugues'), 'fabrica_palavras'),");
  L.push("  ('Troca-Letra', 'troca-letra', 'Troque uma letra de cada vez e forme uma nova palavra na corrente!',");
  L.push("    (SELECT id FROM subjects WHERE slug = 'portugues'), 'troca_letra')");
  L.push('ON CONFLICT (slug) DO NOTHING;');
  L.push('');

  // ---- Seed: palavras ----
  L.push(`-- Banco curado de palavras (${words.length} palavras)`);
  L.push('TRUNCATE palavras;');
  for (const group of chunk(words, 40)) {
    L.push('INSERT INTO palavras (word, length) VALUES');
    L.push(group.map((w) => `  (${sqlStr(w)}, ${w.length})`).join(',\n') + ';');
  }
  L.push('');

  // ---- Seed: montes + listas fechadas ----
  L.push(`-- Montes da Fabrica (${montes.length} montes) e suas listas fechadas`);
  L.push('TRUNCATE fabrica_monte_palavras;');
  L.push('TRUNCATE fabrica_montes CASCADE;');
  L.push('WITH novos_montes (letras, rotulo) AS (');
  L.push('  VALUES');
  L.push(montes.map((m) => `    (${sqlStr(m.letras)}, ${sqlStr(m.rotulo)})`).join(',\n'));
  L.push('),');
  L.push('inseridos AS (');
  L.push('  INSERT INTO fabrica_montes (letras, rotulo)');
  L.push('  SELECT letras, rotulo FROM novos_montes');
  L.push('  RETURNING id, letras');
  L.push(')');
  // mapeia cada palavra da lista fechada ao seu monte via letras
  L.push('INSERT INTO fabrica_monte_palavras (monte_id, word)');
  const mpValues = [];
  for (const m of montes) {
    for (const w of m.palavras) {
      mpValues.push(`  SELECT id, ${sqlStr(w)} FROM inseridos WHERE letras = ${sqlStr(m.letras)}`);
    }
  }
  L.push(mpValues.join('\nUNION ALL\n') + ';');
  L.push('');

  // ---- Seed: troca-letra cadeias ----
  // tamanho_alvo e o comprimento de cadeia COMPROVADAMENTE alcancavel por um
  // caminho simples (ha saida a cada passo ate o alvo) - ver selectStartingWords.
  L.push(`-- Troca-Letra: palavras iniciais (${startingWords.length})`);
  L.push('TRUNCATE troca_letra_cadeias;');
  L.push('INSERT INTO troca_letra_cadeias (palavra_inicial, tamanho_alvo) VALUES');
  L.push(startingWords.map((s) => `  (${sqlStr(s.palavra)}, ${s.tamanhoAlvo})`).join(',\n') + ';');
  L.push('');

  // ---- Seed: troca-letra vizinhancas ----
  const edges = [];
  for (const w of Object.keys(graph).sort()) {
    for (const v of graph[w]) edges.push([w, v]);
  }
  L.push(`-- Troca-Letra: grafo de vizinhanca (${edges.length} arestas direcionadas)`);
  L.push('TRUNCATE troca_letra_vizinhancas;');
  for (const group of chunk(edges, 40)) {
    L.push('INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES');
    L.push(group.map(([a, b]) => `  (${sqlStr(a)}, ${sqlStr(b)})`).join(',\n') + ';');
  }
  L.push('');

  return L.join('\n');
}

// ----------------------------------------------------------------------------
// main
// ----------------------------------------------------------------------------

export function generate(raw = BANCO_PALAVRAS) {
  const words = buildWordBank(raw);
  const graph = buildNeighborGraph(words);
  const montes = buildMontes(words);
  const startingWords = selectStartingWords(graph);
  return { words, graph, montes, startingWords };
}

// Verifica, no momento da geracao, que o grafo satisfaz a garantia de saida.
// Lanca se algo falhar (a migration so e (re)escrita se as invariantes valem).
//
// Garantia documentada (o que de fato garantimos):
//   (1) SAIDA EM TODO NO: todo no do grafo tem >= 1 vizinho (equivalente a
//       everyNodeHasExit do componente). Nenhuma palavra fica num beco de grau 0.
//   (2) ALVO ALCANCAVEL: para toda palavra inicial existe um caminho SIMPLES
//       (sem repetir palavras) que atinge `tamanho_alvo` - ou seja, existe ao
//       menos uma rota em que ha uma saida nao usada a cada passo ate o alvo.
//
// O que NAO garantimos (e e intencional, nao um erro): sob jogo "guloso", a
// turma pode escolher uma rota que chega a um no de grau 1 cujo unico vizinho ja
// esta na corrente; ai a rodada termina como "corrente esgotada" na tela de
// conclusao (sem travar). A Dica sempre aponta uma posicao com saida NAO usada
// quando existe, conduzindo a turma por uma rota valida ate o alvo.
export function verifyExitGuarantee(graph, startingWords) {
  // (1) saida em todo no
  for (const [w, arr] of Object.entries(graph)) {
    if (!arr || arr.length === 0) {
      throw new Error(`No sem saida (grau 0) no grafo: ${w}`);
    }
  }
  // (2) alvo alcancavel por caminho simples a partir de cada inicial
  for (const { palavra, tamanhoAlvo } of startingWords) {
    if (!graph[palavra] || graph[palavra].length === 0) {
      throw new Error(`Palavra inicial sem vizinho (sem saida): ${palavra}`);
    }
    const reach = longestSimplePath(graph, palavra, tamanhoAlvo);
    if (reach < tamanhoAlvo) {
      throw new Error(
        `Palavra inicial "${palavra}" nao alcanca tamanho_alvo ${tamanhoAlvo} ` +
          `(maior caminho simples = ${reach})`
      );
    }
  }
  return true;
}

function main() {
  const { words, graph, montes, startingWords } = generate();

  // Invariante de saida verificada na geracao (ver verifyExitGuarantee).
  verifyExitGuarantee(graph, startingWords);

  const edgeCount = Object.values(graph).reduce((n, arr) => n + arr.length, 0);

  const json = {
    geradoEm: 'scripts/gerar-banco-palavras.mjs',
    totais: {
      palavras: words.length,
      montes: montes.length,
      palavrasIniciais: startingWords.length,
      arestas: edgeCount,
    },
    words,
    montes,
    startingWords,
    graph,
  };

  const seedDir = join(repoRoot, 'supabase', 'seed-data');
  mkdirSync(seedDir, { recursive: true });
  writeFileSync(join(seedDir, 'fabrica-troca-letra.json'), JSON.stringify(json, null, 2) + '\n');

  const sql = buildSql({ words, montes, startingWords, graph });
  writeFileSync(
    join(repoRoot, 'supabase', 'migrations', '20261008000000_fabrica_troca_letra.sql'),
    sql
  );

  console.log('OK:', JSON.stringify(json.totais));
}

// Executa apenas quando chamado diretamente (nao em import de teste).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
