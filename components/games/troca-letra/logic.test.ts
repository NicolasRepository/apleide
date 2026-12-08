import { describe, it, expect } from 'vitest';
import type { TrocaLetraVizinhancas } from '@/lib/types';
import {
  everyNodeHasExit,
  hintablePositions,
  isExactlyOneLetterSwap,
  isValidNeighbor,
  neighborsOf,
} from './logic';

// Pequeno grafo de vizinhança simétrico para os testes. Toda palavra tem ao
// menos uma saída (invariante do FEAT-002).
const graph: TrocaLetraVizinhancas = {
  pato: ['gato', 'rato', 'pata'],
  gato: ['pato', 'rato'],
  rato: ['pato', 'gato', 'ramo'],
  ramo: ['rato', 'remo'],
  remo: ['ramo'],
  pata: ['pato'],
};

describe('Troca-Letra: lógica pura', () => {
  describe('isExactlyOneLetterSwap', () => {
    it('aceita mesmo tamanho com exatamente uma diferença', () => {
      expect(isExactlyOneLetterSwap('pato', 'gato')).toBe(true);
      expect(isExactlyOneLetterSwap('rato', 'ramo')).toBe(true);
    });

    it('rejeita zero trocas (palavras iguais)', () => {
      expect(isExactlyOneLetterSwap('pato', 'pato')).toBe(false);
    });

    it('rejeita duas ou mais trocas', () => {
      expect(isExactlyOneLetterSwap('pato', 'rama')).toBe(false);
      expect(isExactlyOneLetterSwap('casa', 'rosa')).toBe(false);
    });

    it('rejeita tamanhos diferentes', () => {
      expect(isExactlyOneLetterSwap('pato', 'patos')).toBe(false);
    });

    it('é acento-insensível e ignora caixa', () => {
      expect(isExactlyOneLetterSwap('PÁTO', 'gato')).toBe(true);
    });
  });

  describe('isValidNeighbor', () => {
    it('aceita troca de uma letra que resulta em vizinho do grafo', () => {
      expect(isValidNeighbor('pato', 'gato', graph)).toBe(true);
      expect(isValidNeighbor('rato', 'ramo', graph)).toBe(true);
    });

    it('rejeita troca de uma letra para palavra fora do grafo (não-palavra)', () => {
      // 'pato' -> 'poto' é uma troca de uma letra, mas 'poto' não é vizinho curado.
      expect(isExactlyOneLetterSwap('pato', 'poto')).toBe(true);
      expect(isValidNeighbor('pato', 'poto', graph)).toBe(false);
    });

    it('rejeita quando muda zero ou duas+ letras mesmo que o alvo exista', () => {
      expect(isValidNeighbor('pato', 'pato', graph)).toBe(false);
      expect(isValidNeighbor('pato', 'ramo', graph)).toBe(false);
    });

    it('é acento-insensível', () => {
      expect(isValidNeighbor('páto', 'gáto', graph)).toBe(true);
    });
  });

  describe('neighborsOf resolve de forma acento-insensível', () => {
    it('encontra vizinhos pela forma normalizada', () => {
      expect(neighborsOf('PATO', graph)).toContain('gato');
      expect(neighborsOf('páto', graph)).toContain('rato');
    });
  });

  describe('hintablePositions (base da Dica)', () => {
    it('devolve posições que levam a ao menos um vizinho válido', () => {
      const positions = hintablePositions('pato', graph);
      // pato->gato (pos 0), pato->rato (pos 0), pato->pata (pos 3)
      expect(positions).toContain(0);
      expect(positions).toContain(3);
      expect(positions.length).toBeGreaterThanOrEqual(1);
    });

    it('cada posição sugerida realmente tem um vizinho válido', () => {
      const positions = hintablePositions('rato', graph);
      for (const pos of positions) {
        const hasNeighbor = neighborsOf('rato', graph).some((n) => {
          // difere exatamente em uma letra e na posição sugerida
          return isExactlyOneLetterSwap('rato', n) && n[pos] !== 'rato'[pos];
        });
        expect(hasNeighbor).toBe(true);
      }
    });
  });

  describe('everyNodeHasExit: propriedade "sempre há saída em cada passo"', () => {
    it('é verdadeira para o grafo de fixture (todo nó tem >=1 vizinho)', () => {
      expect(everyNodeHasExit(graph)).toBe(true);
    });

    it('é falsa se algum nó ficar sem saída', () => {
      const broken: TrocaLetraVizinhancas = { ...graph, beco: [] };
      expect(everyNodeHasExit(broken)).toBe(false);
    });

    it('é falsa para grafo vazio', () => {
      expect(everyNodeHasExit({})).toBe(false);
    });
  });
});
