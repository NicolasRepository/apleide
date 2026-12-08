import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import type { GameRecord, TrocaLetraCadeia, TrocaLetraVizinhancas } from '@/lib/types';

// Fixture mínima para exercitar o caminho de ESGOTAMENTO: a partir de "pato"
// só existe um vizinho ("poto") e, depois de usá-lo, não sobram vizinhos ainda
// não usados na corrente. O tamanho_alvo é alto (9) de propósito, para que a
// rodada termine por esgotamento ANTES de atingir o alvo - o caso intencional
// descrito na garantia de saída (ver scripts/gerar-banco-palavras.mjs:
// verifyExitGuarantee). "poto" entra aqui apenas como vizinho do grafo de
// teste; não é uma palavra do banco curado real.
const cadeia: TrocaLetraCadeia = {
  id: 'c1',
  palavra_inicial: 'pato',
  tamanho_alvo: 9,
  created_at: '',
};

const vizinhancas: TrocaLetraVizinhancas = {
  pato: ['poto'],
  poto: ['pato'],
};

vi.mock('@/hooks/use-games', () => ({
  useTrocaLetra: () => ({ cadeias: [cadeia], vizinhancas, loading: false }),
}));

const playSound = vi.fn();
vi.mock('@/lib/audio', () => ({ playSound: (k: string) => playSound(k) }));

import { TrocaLetra } from './index';

const game: GameRecord = {
  id: 'g1',
  title: 'Troca-Letra',
  slug: 'troca-letra',
  description: null,
  subject_id: null,
  category: 'portugues',
  game_type: 'troca_letra',
  thumbnail: null,
  created_at: '',
};

function renderGame() {
  const onScore = vi.fn();
  const onComplete = vi.fn();
  render(<TrocaLetra game={game} onScore={onScore} onComplete={onComplete} />);
  return { onScore, onComplete };
}

function enterRound() {
  fireEvent.click(screen.getByRole('button', { name: /Sortear Palavra/i }));
}

function selectPosition(pos: number) {
  const word = screen.getByLabelText('Palavra atual');
  const boxes = within(word).getAllByRole('button');
  fireEvent.click(boxes[pos]);
}

function pressKey(letter: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${letter}$`) }));
}

beforeEach(() => {
  playSound.mockClear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('TrocaLetra (esgotamento de vizinhos)', () => {
  it('conclui (complete) quando esgotam os vizinhos não usados, antes do tamanho_alvo', () => {
    const { onComplete } = renderGame();
    enterRound();

    // pato -> poto (único vizinho). Depois disso não há vizinho novo: esgotou.
    selectPosition(1);
    pressKey('O'); // pato -> poto

    act(() => {
      vi.advanceTimersByTime(800);
    });

    // Terminou por esgotamento (não por alvo: o alvo era 9).
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5); // 1 elo novo
  });
});
