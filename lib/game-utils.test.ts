import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  shuffle,
  normalize,
  stripAccents,
  replaceWord,
  blankOutWord,
  buildGapOptions,
  isVowel,
  isLetter,
  maskWord,
} from '@/lib/game-utils';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('normalize', () => {
  it('apara espaços e passa para minúsculas', () => {
    expect(normalize('  Olá MUNDO ')).toBe('olá mundo');
    expect(normalize('AB')).toBe('ab');
  });
});

describe('stripAccents', () => {
  it('remove os acentos preservando as letras', () => {
    expect(stripAccents('ação')).toBe('acao');
    expect(stripAccents('café')).toBe('cafe');
    expect(stripAccents('sem acento')).toBe('sem acento');
  });
});

describe('shuffle', () => {
  it('mantém os mesmos elementos (apenas reordena)', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input);
    expect(out).toHaveLength(input.length);
    expect([...out].sort()).toEqual([...input].sort());
  });

  it('não muta o array original', () => {
    const input = [1, 2, 3];
    const copy = [...input];
    shuffle(input);
    expect(input).toEqual(copy);
  });
});

describe('replaceWord / blankOutWord', () => {
  it('substitui a primeira ocorrência da palavra ignorando caixa', () => {
    expect(replaceWord('O gato preto', 'gato', 'cão')).toBe('O cão preto');
    expect(replaceWord('Gato e gato', 'gato', 'X')).toBe('X e gato');
  });

  it('escapa caracteres especiais de regex na palavra', () => {
    expect(replaceWord('preço (R$)', '(R$)', 'valor')).toBe('preço valor');
  });

  it('blankOutWord troca a palavra pela lacuna e devolve o texto quando a palavra é nula', () => {
    expect(blankOutWord('a casa azul', 'casa')).toBe('a _____ azul');
    expect(blankOutWord('a casa azul', null)).toBe('a casa azul');
  });
});

describe('buildGapOptions', () => {
  it('sempre inclui a palavra correta e atinge o mínimo de opções', () => {
    const options = buildGapOptions('sol', ['lua'], ['mar', 'rio', 'céu', 'nuvem'], 4);
    expect(options).toContain('sol');
    expect(options.length).toBeGreaterThanOrEqual(4);
    // sem duplicatas
    expect(new Set(options).size).toBe(options.length);
  });

  it('não falha quando o pool é insuficiente para atingir o mínimo', () => {
    const options = buildGapOptions('sol', ['lua'], [], 4);
    expect(options).toContain('sol');
    expect(options).toContain('lua');
    expect(options.length).toBe(2);
  });
});

describe('isVowel / isLetter', () => {
  it('reconhece vogais (inclusive acentuadas) e consoantes', () => {
    expect(isVowel('a')).toBe(true);
    expect(isVowel('á')).toBe(true);
    expect(isVowel('E')).toBe(true);
    expect(isVowel('b')).toBe(false);
  });

  it('reconhece letras e descarta espaços/pontuação', () => {
    expect(isLetter('z')).toBe(true);
    expect(isLetter('ç')).toBe(true);
    expect(isLetter(' ')).toBe(false);
    expect(isLetter('!')).toBe(false);
  });
});

describe('maskWord', () => {
  it('modo completa esconde todas as letras', () => {
    const masked = maskWord('oi', 'lotoleitura_completa');
    expect(masked.every((m) => m.hidden)).toBe(true);
  });

  it('modo vogais esconde as consoantes e mostra as vogais', () => {
    const masked = maskWord('casa', 'lotoleitura_vogais');
    // c (consoante) -> escondida; a (vogal) -> visível
    expect(masked[0]).toEqual({ char: 'c', hidden: true });
    expect(masked[1]).toEqual({ char: 'a', hidden: false });
  });

  it('modo consoantes esconde as vogais e mostra as consoantes', () => {
    const masked = maskWord('casa', 'lotoleitura_consoantes');
    expect(masked[0]).toEqual({ char: 'c', hidden: false });
    expect(masked[1]).toEqual({ char: 'a', hidden: true });
  });

  it('nunca esconde caracteres não-letra (ex.: espaço)', () => {
    const masked = maskWord('a b', 'lotoleitura_completa');
    const space = masked.find((m) => m.char === ' ');
    expect(space?.hidden).toBe(false);
  });
});
