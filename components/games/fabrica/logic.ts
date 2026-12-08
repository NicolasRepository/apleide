import { stripAccents } from '@/lib/game-utils';

// Normaliza para a forma de comparação do jogo: minúscula, sem acento (a
// cedilha também é removida, dobrando ç em c) e somente letras a-z. O teclado
// virtual e os montes emitem letras sem acento, então todas as comparações
// passam por aqui para ficarem acento-insensíveis.
export function toGameLetters(s: string): string {
  return stripAccents(String(s).toLowerCase()).replace(/[^a-z]/g, '');
}

// Conta a multiplicidade de cada letra -> { a: 2, c: 1, ... }
function letterCount(word: string): Record<string, number> {
  const m: Record<string, number> = {};
  for (const ch of word) m[ch] = (m[ch] ?? 0) + 1;
  return m;
}

// true se `word` pode ser montada usando SOMENTE as letras do monte,
// respeitando a multiplicidade (quantidade disponível) de cada letra.
// A comparação é acento-insensível.
export function canFormFromMonte(letters: string, word: string): boolean {
  const avail = letterCount(toGameLetters(letters));
  const need = letterCount(toGameLetters(word));
  for (const ch of Object.keys(need)) {
    if ((avail[ch] ?? 0) < need[ch]) return false;
  }
  return true;
}

// true sse `word` pertence à lista FECHADA (curada) do monte. A validação da
// Fábrica é somente curada: NÃO há dicionário aberto. Comparação acento-insensível.
export function isWordInClosedList(list: string[], word: string): boolean {
  const target = toGameLetters(word);
  if (!target) return false;
  return list.some((w) => toGameLetters(w) === target);
}
