// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  sanitize,
  canFormWord,
  oneLetterSwap,
  buildWordBank,
  buildNeighborGraph,
  buildMontes,
  selectStartingWords,
  longestSimplePath,
  targetForStart,
  verifyExitGuarantee,
  generate,
} from '../../scripts/gerar-banco-palavras.mjs';

// O gerador é um módulo .mjs Node puro (sem tipos): o `allowJs` do projeto
// infere as funções, mas os retornos chegam como `{}`, o que quebra os acessos
// indexados sob `noImplicitAny`. Tipamos localmente com as formas concretas que
// o próprio gerador produz (ver scripts/gerar-banco-palavras.mjs).
type Grafo = Record<string, string[]>;
type PalavraInicial = { palavra: string; tamanhoAlvo: number };

describe('gerar-banco-palavras: lógica pura', () => {
  it('sanitize remove acento, baixa caixa e mantém apenas a-z', () => {
    expect(sanitize('Avião')).toBe('aviao');
    expect(sanitize('CORAÇÃO')).toBe('coracao');
    expect(sanitize('Troca-Letra')).toBe('trocaletra');
  });

  it('canFormWord respeita a multiplicidade das letras', () => {
    expect(canFormWord('abraco', 'cabra')).toBe(true);
    expect(canFormWord('abraco', 'arara')).toBe(false); // precisa de 3 'a'... tem 2
    expect(canFormWord('casa', 'asa')).toBe(true);
    expect(canFormWord('casa', 'assa')).toBe(false); // precisa de 2 's', tem 1
    expect(canFormWord('casa', 'zzz')).toBe(false);
  });

  it('oneLetterSwap é verdadeiro sse mesmo tamanho e exatamente uma diferença', () => {
    expect(oneLetterSwap('casa', 'caso')).toBe(true);
    expect(oneLetterSwap('casa', 'rosa')).toBe(false); // duas diferenças
    expect(oneLetterSwap('casa', 'casa')).toBe(false); // idênticas
    expect(oneLetterSwap('casa', 'casas')).toBe(false); // tamanhos diferentes
    expect(oneLetterSwap('mala', 'bala')).toBe(true);
  });

  it('buildWordBank produz lista única, ordenada, só a-z e sem palavras de 1 letra', () => {
    const bank = buildWordBank(['Casa', 'casa', 'Avião', 'a', 'Pó', 'sol']);
    expect(bank).toEqual([...bank].sort());
    expect(new Set(bank).size).toBe(bank.length);
    expect(bank.every((w: string) => /^[a-z]+$/.test(w))).toBe(true);
    expect(bank.every((w: string) => w.length >= 2)).toBe(true);
    expect(bank).toContain('casa');
    expect(bank).not.toContain('a');
  });

  it('buildNeighborGraph só cria arestas de troca de exatamente uma letra e é simétrico', () => {
    const graph = buildNeighborGraph(['casa', 'caso', 'rosa', 'rasa', 'mala', 'bala']) as Grafo;
    for (const a of Object.keys(graph)) {
      for (const b of graph[a]) {
        expect(oneLetterSwap(a, b)).toBe(true);
        expect(graph[b]).toContain(a); // simetria
      }
    }
    expect(graph['casa']).toContain('caso');
    expect(graph['mala']).toContain('bala');
  });

  it('longestSimplePath mede o maior caminho sem repetir nós (limitado ao teto)', () => {
    // cadeia linear a-b-c-d: caminho simples de 4 nós a partir de "a"
    const linear = { a: ['b'], b: ['a', 'c'], c: ['b', 'd'], d: ['c'] };
    expect(longestSimplePath(linear, 'a', 6)).toBe(4);
    expect(longestSimplePath(linear, 'a', 2)).toBe(2); // teto corta em 2
    // nó isolado de grau 0 só alcança ele mesmo (comprimento 1)
    expect(longestSimplePath({ x: [] }, 'x', 6)).toBe(1);
  });

  it('targetForStart nunca excede o tamanho da palavra nem o alcançável, com piso 2', () => {
    const linear = { aaaa: ['bbbb'], bbbb: ['aaaa'] }; // só 2 nós alcançáveis
    expect(targetForStart(linear, 'aaaa')).toBe(2);
    const isolado = { sozi: [] };
    expect(targetForStart(isolado, 'sozi')).toBe(2); // piso 2
  });
});

describe('gerar-banco-palavras: dados gerados (invariantes)', () => {
  const data = generate() as {
    words: string[];
    graph: Grafo;
    montes: { letras: string; rotulo: string; palavras: string[] }[];
    startingWords: PalavraInicial[];
  };

  it('o banco tem mais de 500 palavras', () => {
    expect(data.words.length).toBeGreaterThan(500);
  });

  it('gera entre 30 e 50 montes, cada um de 6-9 letras e lista fechada não-vazia', () => {
    expect(data.montes.length).toBeGreaterThanOrEqual(30);
    expect(data.montes.length).toBeLessThanOrEqual(50);
    for (const m of data.montes) {
      expect(m.letras.length).toBeGreaterThanOrEqual(6);
      expect(m.letras.length).toBeLessThanOrEqual(9);
      expect(m.palavras.length).toBeGreaterThan(0);
    }
  });

  it('toda palavra da lista fechada de um monte é formável com as letras do monte', () => {
    for (const m of data.montes) {
      for (const w of m.palavras) {
        expect(canFormWord(m.letras, w)).toBe(true);
      }
    }
  });

  it('TODO nó de cadeia (palavra inicial) tem ao menos um vizinho (saída garantida)', () => {
    expect(data.startingWords.length).toBeGreaterThan(0);
    for (const s of data.startingWords) {
      expect(data.graph[s.palavra]).toBeDefined();
      expect(data.graph[s.palavra].length).toBeGreaterThanOrEqual(1);
    }
  });

  it('garantia de saída reforçada: todo nó tem grau >= 1 e todo início alcança seu tamanho_alvo por caminho simples', () => {
    // (1) nenhum nó de grau 0 (equivalente a everyNodeHasExit do componente)
    for (const [w, arr] of Object.entries(data.graph) as [string, string[]][]) {
      expect(arr.length, `nó sem saída: ${w}`).toBeGreaterThanOrEqual(1);
    }
    // (2) cada palavra inicial alcança seu tamanho_alvo por um caminho SIMPLES
    // (há uma rota com saída não usada a cada passo até o alvo)
    for (const s of data.startingWords) {
      expect(s.tamanhoAlvo).toBeGreaterThanOrEqual(3);
      const reach = longestSimplePath(data.graph, s.palavra, s.tamanhoAlvo);
      expect(reach, `${s.palavra} não alcança ${s.tamanhoAlvo}`).toBeGreaterThanOrEqual(
        s.tamanhoAlvo
      );
    }
  });

  it('verifyExitGuarantee aceita os dados gerados e rejeita um nó de grau 0', () => {
    expect(verifyExitGuarantee(data.graph, data.startingWords)).toBe(true);
    // grafo com um nó sem saída deve falhar
    const quebrado = { pato: ['gato'], gato: ['pato'], ceco: [] };
    expect(() => verifyExitGuarantee(quebrado, [])).toThrow();
    // início que não alcança o alvo pedido deve falhar
    expect(() =>
      verifyExitGuarantee({ pato: ['gato'], gato: ['pato'] }, [
        { palavra: 'pato', tamanhoAlvo: 5 },
      ])
    ).toThrow();
  });

  it('todo vizinho também aponta de volta e difere por exatamente uma letra', () => {
    for (const a of Object.keys(data.graph)) {
      for (const b of data.graph[a]) {
        expect(oneLetterSwap(a, b)).toBe(true);
        expect(data.graph[b]).toContain(a);
      }
    }
  });
});
