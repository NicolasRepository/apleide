import { stripAccents } from '@/lib/game-utils';
import type { TrocaLetraVizinhancas } from '@/lib/types';

// Normaliza para a forma de comparação do jogo: minúscula, sem acento (a
// cedilha também é removida, dobrando ç em c) e somente letras a-z. O
// VirtualKeyboard emite MAIÚSCULAS sem acento; as palavras curadas estão em
// minúsculas sem acento. Tudo passa por aqui para a comparação ficar
// acento-insensível.
export function toGameLetters(s: string): string {
  return stripAccents(String(s).toLowerCase()).replace(/[^a-z]/g, '');
}

// true sse `a` e `b` têm o mesmo tamanho e diferem em EXATAMENTE uma posição.
// Comparação acento-insensível. Palavras iguais (0 trocas) ou de tamanhos
// diferentes retornam false.
export function isExactlyOneLetterSwap(a: string, b: string): boolean {
  const x = toGameLetters(a);
  const y = toGameLetters(b);
  if (x.length !== y.length) return false;
  if (x === y) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== y[i]) diff++;
    if (diff > 1) return false;
  }
  return diff === 1;
}

// true sse `next` é um vizinho VÁLIDO de `current` no grafo pré-computado E
// difere dele em exatamente uma letra. O grafo é a fonte da verdade da lista
// curada (só entram palavras curadas), então estar no grafo equivale a ser uma
// palavra válida. Comparação acento-insensível.
export function isValidNeighbor(
  current: string,
  next: string,
  neighborMap: TrocaLetraVizinhancas
): boolean {
  if (!isExactlyOneLetterSwap(current, next)) return false;
  const neighbors = neighborsOf(current, neighborMap);
  const target = toGameLetters(next);
  return neighbors.some((n) => toGameLetters(n) === target);
}

// Vizinhos de uma palavra no grafo, resolvidos de forma acento-insensível
// (as chaves do grafo estão em minúsculas sem acento).
export function neighborsOf(
  word: string,
  neighborMap: TrocaLetraVizinhancas
): string[] {
  const key = toGameLetters(word);
  if (neighborMap[key]) return neighborMap[key];
  const found = Object.keys(neighborMap).find((k) => toGameLetters(k) === key);
  return found ? neighborMap[found] : [];
}

// Posições (índices) de `word` que, trocando apenas aquela letra, levam a pelo
// menos um vizinho válido. Base da "Dica": o grafo garante ao menos uma saída
// por nó, então para uma palavra com vizinhos isto nunca é vazio.
export function hintablePositions(
  word: string,
  neighborMap: TrocaLetraVizinhancas
): number[] {
  const positions = new Set<number>();
  for (const neighbor of neighborsOf(word, neighborMap)) {
    const i = firstDiffIndex(word, neighbor);
    if (i >= 0) positions.add(i);
  }
  return Array.from(positions).sort((a, b) => a - b);
}

// Índice da primeira (e única, para vizinhos válidos) posição diferente entre
// duas palavras de mesmo tamanho; -1 se forem iguais ou de tamanhos diferentes.
function firstDiffIndex(a: string, b: string): number {
  const x = toGameLetters(a);
  const y = toGameLetters(b);
  if (x.length !== y.length) return -1;
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== y[i]) return i;
  }
  return -1;
}

// true sse TODO nó de cadeia (palavra que aparece como chave do grafo) tem ao
// menos uma saída, isto é, pelo menos um vizinho válido. Esta é a propriedade
// "sempre há saída em cada passo" garantida pelo FEAT-002.
export function everyNodeHasExit(neighborMap: TrocaLetraVizinhancas): boolean {
  const keys = Object.keys(neighborMap);
  if (keys.length === 0) return false;
  return keys.every((k) => (neighborMap[k]?.length ?? 0) >= 1);
}
