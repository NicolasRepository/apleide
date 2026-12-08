import { supabase } from './client';
import type {
  LiteracyLevel,
  Subject,
  GameRecord,
  Song,
  SongLine,
  RawSongLineWithGaps,
  LotoleituraWord,
  Palavra,
  FabricaMonte,
  TrocaLetraCadeia,
  TrocaLetraVizinhancas,
} from '@/lib/types';

export async function fetchSongLinesWithGaps(songId: string): Promise<RawSongLineWithGaps[]> {
  const { data, error } = await supabase
    .from('song_lines')
    .select('*, gaps:song_line_gaps(*)')
    .eq('song_id', songId)
    .order('line_order');
  if (error) throw error;
  return (data ?? []) as RawSongLineWithGaps[];
}

export async function fetchSubjects(): Promise<Subject[]> {
  const { data, error } = await supabase.from('subjects').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function fetchLiteracyLevels(): Promise<LiteracyLevel[]> {
  const { data, error } = await supabase.from('literacy_levels').select('*').order('order_index');
  if (error) throw error;
  return data ?? [];
}

// games agora só tem 3 linhas (módulos) — sem join de song/literacy_level
export async function fetchGames(): Promise<GameRecord[]> {
  const { data, error } = await supabase
    .from('games')
    .select('*, subject:subjects(*)')
    .order('created_at');
  if (error) throw error;
  return (data ?? []) as GameRecord[];
}

export async function fetchGameBySlug(slug: string): Promise<GameRecord | null> {
  const { data, error } = await supabase
    .from('games')
    .select('*, subject:subjects(*)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data as GameRecord | null;
}

// NOVO: catálogo de músicas p/ tela de seleção dentro do jogo
export async function fetchSongs(): Promise<Song[]> {
  const { data, error } = await supabase
    .from('songs')
    .select('*, literacy_level:literacy_levels(*)')
    .order('title');
  if (error) throw error;
  return (data ?? []) as Song[];
}
export async function fetchLotoleituraWords(): Promise<LotoleituraWord[]> {
  const { data, error } = await supabase.from('lotoleitura_words').select('*').order('created_at');
  if (error) throw error;
  return (data ?? []) as LotoleituraWord[];
}

// --- Fabrica de Palavras / Troca-Letra ---

// Banco curado de palavras (caso algum jogo precise da lista bruta).
export async function fetchPalavras(): Promise<Palavra[]> {
  const { data, error } = await supabase.from('palavras').select('*').order('word');
  if (error) throw error;
  return (data ?? []) as Palavra[];
}

// Montes da Fabrica com a lista fechada de palavras formáveis já embutida.
export async function fetchFabricaMontes(): Promise<FabricaMonte[]> {
  const { data, error } = await supabase
    .from('fabrica_montes')
    .select('*, palavras:fabrica_monte_palavras(word)')
    .order('created_at');
  if (error) throw error;
  type Row = Omit<FabricaMonte, 'palavras'> & { palavras: { word: string }[] | null };
  return ((data ?? []) as Row[]).map((m) => ({
    ...m,
    palavras: (m.palavras ?? []).map((p) => p.word),
  }));
}

export async function fetchTrocaLetraCadeias(): Promise<TrocaLetraCadeia[]> {
  const { data, error } = await supabase
    .from('troca_letra_cadeias')
    .select('*')
    .order('palavra_inicial');
  if (error) throw error;
  return (data ?? []) as TrocaLetraCadeia[];
}

// Grafo de vizinhança completo, agrupado como Record<palavra, vizinhas[]>.
export async function fetchTrocaLetraVizinhancas(): Promise<TrocaLetraVizinhancas> {
  const { data, error } = await supabase
    .from('troca_letra_vizinhancas')
    .select('palavra, vizinha')
    .order('palavra');
  if (error) throw error;
  const graph: TrocaLetraVizinhancas = {};
  for (const row of (data ?? []) as { palavra: string; vizinha: string }[]) {
    (graph[row.palavra] ??= []).push(row.vizinha);
  }
  return graph;
}
