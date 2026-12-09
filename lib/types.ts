export type UserRole = 'usuario_comum' | 'usuario_autorizado' | 'usuario_admin';

export type AccountStatus = 'ativo' | 'pendente';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  account_status?: AccountStatus;
  requested_role?: UserRole | null;
}

export interface Subject {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  created_at: string;
}

export interface LiteracyLevel {
  id: string;
  slug: string;
  name: string;
  order_index: number;
}

export type Difficulty = 'facil' | 'medio' | 'dificil';

export interface Song {
  id: string;
  title: string;
  artist: string | null;
  literacy_level_id: string | null;
  literacy_level?: LiteracyLevel | null;
  difficulty: Difficulty;
}

export interface SongLine {
  id: string;
  song_id: string;
  line_order: number;
  text: string;
}

export interface SongLineGap {
  id: string;
  song_line_id: string;
  gap_word: string;
  gap_options: string[];
}

export interface RawSongLineWithGaps extends SongLine {
  gaps: SongLineGap[];
}

// linha já "jogável": lacuna sorteada + opções completadas, pronta pro jogo usar
export interface PlayLine {
  id: string;
  line_order: number;
  text: string;
  gap: { word: string; options: string[] } | null;
}

export type GameType =
  | 'texto_lacunado'
  | 'texto_fatiado'
  | 'fatiado_lacunado'
  | 'lotoleitura_vogais'
  | 'lotoleitura_consoantes'
  | 'lotoleitura_completa'
  | 'forca'
  | 'memoria_lotoleitura'
  | 'fabrica_palavras'
  | 'troca_letra';

export interface LotoleituraWord {
  id: string;
  word: string;
  image_url: string;
  literacy_level_id: string | null;
  created_at: string;
}

// --- Fabrica de Palavras / Troca-Letra ---

export interface Palavra {
  id: string;
  word: string;
  length: number | null;
  created_at: string;
}

// Monte de letras da Fabrica, já com a lista fechada de palavras formáveis.
export interface FabricaMonte {
  id: string;
  letras: string;
  rotulo: string | null;
  created_at: string;
  palavras: string[];
}

export interface TrocaLetraCadeia {
  id: string;
  palavra_inicial: string;
  tamanho_alvo: number;
  created_at: string;
}

// Grafo de vizinhança do Troca-Letra: cada palavra mapeia para as palavras que
// diferem dela em exatamente uma letra (há sempre ao menos uma saída por nó).
export type TrocaLetraVizinhancas = Record<string, string[]>;

export interface GameRecord {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  subject_id: string | null;
  subject?: Subject | null;
  category: string;
  game_type: GameType;
  thumbnail: string | null;
  created_at: string;
}

export interface UserProgress {
  id: string;
  user_id: string;
  game_id: string;
  score: number;
  completed: boolean;
  played_at: string;
  game?: GameRecord | null;
}

// --- Acessibilidade ---
export type DeviceMode = 'pc' | 'lousa';
export type VisualMode = 'cores_vivas' | 'alto_contraste';
export type LayoutMode = 'tela_cheia' | 'rodape_fixo';
export type CorrectionMode = 'imediata' | 'livre'; // NOVO

// Escala contínua dos elementos da tela, em porcentagem (inteiro).
// Substitui o antigo toggle PC/Lousa: o usuário escolhe de 10% a 300%.
export const ELEMENT_SCALE_MIN = 10;
export const ELEMENT_SCALE_MAX = 300;
export const ELEMENT_SCALE_DEFAULT = 100;

export interface AccessibilitySettings {
  deviceMode: DeviceMode;
  visualMode: VisualMode;
  layoutMode: LayoutMode;
  correctionMode: CorrectionMode; // NOVO
  elementScale: number; // porcentagem inteira entre ELEMENT_SCALE_MIN e ELEMENT_SCALE_MAX
}

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  deviceMode: 'pc',
  visualMode: 'cores_vivas',
  layoutMode: 'tela_cheia',
  correctionMode: 'imediata',
  elementScale: ELEMENT_SCALE_DEFAULT,
};

// Garante um valor de escala válido: inteiro, dentro de [MIN, MAX].
// Valores não finitos (NaN/Infinity) caem no mínimo, pois Math.max(MIN, NaN) === NaN,
// então tratamos explicitamente para nunca propagar NaN às configurações.
export function clampElementScale(n: number): number {
  if (!Number.isFinite(n)) return ELEMENT_SCALE_DEFAULT;
  return Math.min(ELEMENT_SCALE_MAX, Math.max(ELEMENT_SCALE_MIN, Math.round(n)));
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
};

export interface GameProps {
  game: GameRecord;
  onScore: (score: number) => void;
  onComplete: (finalScore: number) => void;
  onExit?: () => void;
}

export function isAuthorized(role: UserRole | undefined | null): boolean {
  return role === 'usuario_autorizado' || role === 'usuario_admin';
}

export function isAdmin(role: UserRole | undefined | null): boolean {
  return role === 'usuario_admin';
}

export function isPending(
  p: { account_status?: AccountStatus } | null | undefined
): boolean {
  return p?.account_status === 'pendente';
}
