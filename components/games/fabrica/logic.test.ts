import { describe, it, expect } from 'vitest';
import { canFormFromMonte, isWordInClosedList, toGameLetters } from './logic';

describe('Fábrica de Palavras: lógica pura', () => {
  it('toGameLetters baixa caixa, remove acento (inclusive cedilha) e mantém a-z', () => {
    expect(toGameLetters('Avião')).toBe('aviao');
    expect(toGameLetters('AÇÚCAR')).toBe('acucar');
    expect(toGameLetters('Ca-sa 1')).toBe('casa');
  });

  describe('canFormFromMonte respeita a multiplicidade das letras', () => {
    it('aceita palavra formável e é acento-insensível', () => {
      expect(canFormFromMonte('abraco', 'cabra')).toBe(true);
      expect(canFormFromMonte('casa', 'asa')).toBe(true);
      // monte com acento, palavra alvo sem acento: ainda forma
      expect(canFormFromMonte('coração', 'arco')).toBe(true);
    });

    it('rejeita quando falta multiplicidade ou letra', () => {
      expect(canFormFromMonte('abraco', 'arara')).toBe(false); // precisa 3 'a'
      expect(canFormFromMonte('casa', 'assa')).toBe(false); // precisa 2 's'
      expect(canFormFromMonte('casa', 'zzz')).toBe(false); // letra ausente
    });
  });

  describe('isWordInClosedList valida SOMENTE contra a lista fechada curada', () => {
    const closed = ['casa', 'asa', 'saca'];

    it('aceita palavra presente na lista fechada (acento-insensível)', () => {
      expect(isWordInClosedList(closed, 'casa')).toBe(true);
      expect(isWordInClosedList(closed, 'CASA')).toBe(true);
      expect(isWordInClosedList(closed, 'Casá')).toBe(true);
    });

    it('rejeita palavra ausente da lista fechada mesmo que seja formável', () => {
      // 'cas' é formável com as letras de 'casa', mas NÃO está na lista curada.
      expect(canFormFromMonte('casa', 'cas')).toBe(true);
      expect(isWordInClosedList(closed, 'cas')).toBe(false);
    });

    it('rejeita string vazia', () => {
      expect(isWordInClosedList(closed, '')).toBe(false);
    });
  });
});
