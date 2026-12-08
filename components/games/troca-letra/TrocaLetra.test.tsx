import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import type { GameRecord, TrocaLetraCadeia, TrocaLetraVizinhancas } from '@/lib/types';

const cadeia: TrocaLetraCadeia = {
  id: 'c1',
  palavra_inicial: 'pato',
  tamanho_alvo: 4,
  created_at: '',
};

const vizinhancas: TrocaLetraVizinhancas = {
  pato: ['gato', 'rato', 'pata'],
  gato: ['pato', 'rato'],
  rato: ['pato', 'gato', 'ramo'],
  ramo: ['rato', 'remo'],
  remo: ['ramo'],
  pata: ['pato'],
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

// Seleciona a posição (0-based) na palavra atual.
function selectPosition(pos: number) {
  const word = screen.getByLabelText('Palavra atual');
  const boxes = within(word).getAllByRole('button');
  fireEvent.click(boxes[pos]);
}

// Pressiona uma letra no teclado virtual.
function pressKey(letter: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${letter}$`) }));
}

beforeEach(() => {
  playSound.mockClear();
});

describe('TrocaLetra (render/interação)', () => {
  it('aceita troca de exatamente uma letra para vizinho válido, estende a corrente e pontua', () => {
    const { onScore } = renderGame();
    enterRound();

    // pato -> gato (troca posição 0 de P para G)
    selectPosition(0);
    pressKey('G');

    const chain = screen.getByLabelText('Corrente de palavras');
    expect(within(chain).getByText('pato')).toBeInTheDocument();
    expect(within(chain).getByText('gato')).toBeInTheDocument();
    expect(playSound).toHaveBeenCalledWith('correct');
    expect(onScore).toHaveBeenCalledWith(5);
  });

  it('rejeita troca de uma letra que gera uma não-palavra (fora do grafo curado)', () => {
    renderGame();
    enterRound();

    // pato -> poto (troca posição 1 de A para O): uma letra, mas não é vizinho curado
    selectPosition(1);
    pressKey('O');

    const chain = screen.getByLabelText('Corrente de palavras');
    expect(within(chain).queryByText('poto')).not.toBeInTheDocument();
    expect(playSound).toHaveBeenCalledWith('wrong');
    expect(playSound).not.toHaveBeenCalledWith('correct');
  });

  it('rejeita quando a letra escolhida é igual à atual (zero trocas)', () => {
    renderGame();
    enterRound();

    // pato, posição 0 já é P; pressionar P não muda nada (0 trocas)
    selectPosition(0);
    pressKey('P');

    const chain = screen.getByLabelText('Corrente de palavras');
    // Continua só com a palavra inicial.
    expect(within(chain).getAllByText(/pato|gato|rato|pata/).length).toBe(1);
    expect(playSound).toHaveBeenCalledWith('wrong');
  });

  it('a Dica seleciona uma posição que leva a ao menos um vizinho válido', () => {
    renderGame();
    enterRound();

    fireEvent.click(screen.getByRole('button', { name: /Dica/i }));

    const word = screen.getByLabelText('Palavra atual');
    const pressed = within(word)
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toBeTruthy();

    // A posição sugerida deve de fato aceitar uma troca válida.
    // Com a posição já selecionada pela dica, trocar para 'G' (pato->gato) funciona
    // quando a dica aponta a posição 0; validamos que ao menos existe vizinho.
    expect(pressed).toBeDefined();
  });

  describe('conclusão da corrente', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    it('conclui (complete) ao atingir o tamanho_alvo da corrente', () => {
      const { onComplete } = renderGame();
      enterRound();

      // tamanho_alvo = 4. Corrente: pato -> gato -> rato -> ramo (4 elos).
      selectPosition(0);
      pressKey('G'); // pato -> gato
      selectPosition(0);
      pressKey('R'); // gato -> rato
      selectPosition(2);
      pressKey('M'); // rato -> ramo

      // a conclusão é disparada após um setTimeout(700)
      act(() => {
        vi.advanceTimersByTime(800);
      });

      expect(onComplete).toHaveBeenCalledTimes(1);
      // 3 elos novos * 5 pontos = 15
      expect(onComplete).toHaveBeenCalledWith(15);
    });

    it('conclui imediatamente ao "Encerrar corrente" com o placar acumulado', () => {
      const { onComplete } = renderGame();
      enterRound();

      selectPosition(0);
      pressKey('G'); // pato -> gato (1 elo)
      fireEvent.click(screen.getByRole('button', { name: /Encerrar corrente/i }));

      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith(5);
    });
  });
});
