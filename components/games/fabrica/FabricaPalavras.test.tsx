import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import type { FabricaMonte, GameRecord } from '@/lib/types';

// Monte de teste: letras "casa" com lista fechada curada { casa, asa, saca }.
const monte: FabricaMonte = {
  id: 'm1',
  letras: 'casa',
  rotulo: 'casa',
  created_at: '',
  palavras: ['casa', 'asa', 'saca'],
};

vi.mock('@/hooks/use-games', () => ({
  useFabricaMontes: () => ({ montes: [monte], loading: false }),
}));

const playSound = vi.fn();
vi.mock('@/lib/audio', () => ({ playSound: (k: string) => playSound(k) }));

import { FabricaPalavras } from './index';

const game: GameRecord = {
  id: 'g1',
  title: 'Fábrica de Palavras',
  slug: 'fabrica-de-palavras',
  description: null,
  subject_id: null,
  category: 'portugues',
  game_type: 'fabrica_palavras',
  thumbnail: null,
  created_at: '',
};

function renderGame() {
  const onScore = vi.fn();
  const onComplete = vi.fn();
  render(<FabricaPalavras game={game} onScore={onScore} onComplete={onComplete} />);
  return { onScore, onComplete };
}

// Entra na rodada escolhendo o monte na tela de seleção.
function enterRound() {
  fireEvent.click(screen.getByRole('button', { name: /Sortear Monte/i }));
}

// Toca nas letras do monte, na ordem, para montar uma palavra na bandeja.
// Como há letras repetidas, clicamos sempre no primeiro botão disponível com o
// rótulo pedido dentro do "Monte".
function typeWord(word: string) {
  const pile = screen.getByLabelText('Monte de letras');
  for (const ch of word.toUpperCase()) {
    const btn = within(pile)
      .getAllByRole('button', { name: new RegExp(`Letra ${ch}$`) })[0];
    fireEvent.click(btn);
  }
}

beforeEach(() => {
  playSound.mockClear();
});

describe('FabricaPalavras (render/interação)', () => {
  it('aceita uma palavra da lista fechada, registra no mural e pontua', () => {
    const { onScore } = renderGame();
    enterRound();

    typeWord('asa');
    fireEvent.click(screen.getByRole('button', { name: /Confirmar palavra/i }));

    const mural = screen.getByLabelText('Mural de palavras descobertas');
    expect(within(mural).getByText('asa')).toBeInTheDocument();
    expect(playSound).toHaveBeenCalledWith('correct');
    expect(onScore).toHaveBeenCalledWith(5);
    expect(screen.getByText(/Palavras descobertas: 1 \/ 3/)).toBeInTheDocument();
  });

  it('rejeita uma palavra formável que NÃO está na lista fechada', () => {
    renderGame();
    enterRound();

    // "cas" é formável com c,a,s mas não está na lista curada.
    typeWord('cas');
    fireEvent.click(screen.getByRole('button', { name: /Confirmar palavra/i }));

    const mural = screen.getByLabelText('Mural de palavras descobertas');
    expect(within(mural).queryByText('cas')).not.toBeInTheDocument();
    expect(playSound).toHaveBeenCalledWith('wrong');
    expect(playSound).not.toHaveBeenCalledWith('correct');
  });

  it('não registra a mesma palavra duas vezes no mural', () => {
    renderGame();
    enterRound();

    typeWord('asa');
    fireEvent.click(screen.getByRole('button', { name: /Confirmar palavra/i }));
    // monta "asa" de novo
    typeWord('asa');
    fireEvent.click(screen.getByRole('button', { name: /Confirmar palavra/i }));

    const mural = screen.getByLabelText('Mural de palavras descobertas');
    expect(within(mural).getAllByText('asa')).toHaveLength(1);
    expect(screen.getByText(/Palavras descobertas: 1 \/ 3/)).toBeInTheDocument();
  });

  it('"Outra palavra com estas letras" limpa a bandeja', () => {
    renderGame();
    enterRound();

    typeWord('asa');
    const tray = screen.getByLabelText('Bandeja de montagem');
    expect(within(tray).getAllByRole('button').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Outra palavra com estas letras/i }));
    expect(within(tray).queryAllByRole('button')).toHaveLength(0);
  });

  describe('conclusão da rodada', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    function confirm() {
      fireEvent.click(screen.getByRole('button', { name: /Confirmar palavra/i }));
    }

    it('conclui a rodada (complete) ao descobrir todas as N palavras do alvo', () => {
      const { onComplete } = renderGame();
      enterRound();

      // alvo = min(5, 3) = 3 palavras: casa, asa, saca
      typeWord('casa');
      confirm();
      typeWord('asa');
      confirm();
      typeWord('saca');
      confirm();

      // a conclusão é disparada após um setTimeout(700)
      act(() => {
        vi.advanceTimersByTime(800);
      });

      expect(onComplete).toHaveBeenCalledTimes(1);
      // 3 palavras * 5 pontos = 15
      expect(onComplete).toHaveBeenCalledWith(15);
    });

    it('conclui imediatamente ao "Encerrar rodada" com o placar acumulado', () => {
      const { onComplete } = renderGame();
      enterRound();

      typeWord('asa');
      confirm();
      fireEvent.click(screen.getByRole('button', { name: /Encerrar rodada/i }));

      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith(5);
    });
  });
});
