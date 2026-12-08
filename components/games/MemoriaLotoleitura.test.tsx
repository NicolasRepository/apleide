import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import type { LotoleituraWord } from '@/lib/types';

// Mocks de infraestrutura: áudio e pré-carregamento de imagens não devem
// depender de rede/mídia nos testes. Com ready=true o tabuleiro é renderizado
// direto, sem a tela de carregamento.
const playSound = vi.fn();
vi.mock('@/lib/audio', () => ({ playSound: (k: string) => playSound(k) }));
vi.mock('@/hooks/use-image-preload', () => ({ useImagePreload: () => ({ ready: true }) }));

// shuffle identidade: deixa a ordem do baralho previsível para localizar pares.
// buildDeck gera, por palavra, a carta imagem seguida da carta nome.
vi.mock('@/lib/game-utils', async (orig) => {
  const actual = await orig<typeof import('@/lib/game-utils')>();
  return { ...actual, shuffle: <T,>(a: T[]) => a };
});

import { MemoriaContent } from './MemoriaLotoleitura';

function makeWords(n: number): LotoleituraWord[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `w${i}`,
    word: `palavra${i}`,
    image_url: `https://example.test/img${i}.png`,
    literacy_level_id: null,
    created_at: '',
  }));
}

function renderContent(overrides: Partial<Parameters<typeof MemoriaContent>[0]> = {}) {
  const addScore = vi.fn();
  const complete = vi.fn();
  const words = overrides.words ?? makeWords(5);
  render(
    <MemoriaContent
      count={overrides.count ?? 5}
      words={words}
      isHighContrast={overrides.isHighContrast ?? false}
      isFixedFooter={overrides.isFixedFooter ?? false}
      isLousa={overrides.isLousa ?? false}
      addScore={overrides.addScore ?? addScore}
      complete={overrides.complete ?? complete}
    />
  );
  return { addScore, complete, words };
}

beforeEach(() => {
  playSound.mockClear();
});

describe('MemoriaContent (comportamento)', () => {
  it('virar a imagem e o nome do mesmo par casa o par e pontua', () => {
    const { addScore, words } = renderContent({ count: 5 });

    const first = words[0];
    // Antes de virar, todas as cartas mostram "Carta virada".
    const covered = screen.getAllByRole('button', { name: 'Carta virada' });
    expect(covered).toHaveLength(10); // 5 pares -> 10 cartas

    // Com shuffle identidade o baralho é [img0, name0, img1, name1, ...], então
    // covered[0] é a imagem do par 0 e covered[1] é o nome do par 0.
    // Vira a imagem do primeiro par.
    fireEvent.click(covered[0]);
    expect(screen.getByRole('button', { name: `Imagem de ${first.word}` })).toBeInTheDocument();

    // Vira o nome correspondente (ainda coberto, mesmo wordId).
    fireEvent.click(covered[1]);

    // O par casa: pontua 10 e ambas as cartas ficam desabilitadas (casadas).
    expect(playSound).toHaveBeenCalledWith('correct');
    expect(addScore).toHaveBeenCalledWith(10);
    expect(screen.getByRole('button', { name: `Imagem de ${first.word}` })).toBeDisabled();
    expect(screen.getByRole('button', { name: new RegExp(`^${first.word}$`) })).toBeDisabled();
  });

  it('virar duas cartas de pares diferentes não casa e toca som de erro', () => {
    const { addScore, words } = renderContent({ count: 5 });
    const covered = screen.getAllByRole('button', { name: 'Carta virada' });

    // covered[0] = imagem do par 0; covered[2] = imagem do par 1.
    fireEvent.click(covered[0]);
    fireEvent.click(covered[2]);

    expect(playSound).toHaveBeenCalledWith('wrong');
    expect(addScore).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: `Imagem de ${words[0].word}` })
    ).toBeInTheDocument();
  });

  describe('conclusão', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    it('conclui a rodada ao casar todos os pares, somando o placar', () => {
      // count=5 mas só 2 palavras cadastradas: actualPairs = min(2,5) = 2,
      // então casar os 2 pares conclui a rodada.
      const words = makeWords(2);
      const { complete } = renderContent({ count: 5, words });

      // Baralho [img0, name0, img1, name1]. Casa par a par pelos pares de
      // cartas ainda cobertas (as já casadas ficam desabilitadas).
      for (let i = 0; i < words.length; i++) {
        const covered = screen.getAllByRole('button', { name: 'Carta virada' });
        fireEvent.click(covered[0]);
        fireEvent.click(covered[1]);
      }

      act(() => {
        vi.advanceTimersByTime(700);
      });

      expect(complete).toHaveBeenCalledTimes(1);
      expect(complete).toHaveBeenCalledWith(20); // 2 pares * 10
    });
  });
});

describe('MemoriaContent (rodapé fixo)', () => {
  it('no modo rodapé fixo, as cartas ficam dentro do GameFooterBar fixo', () => {
    const { words } = renderContent({ count: 5, isFixedFooter: true });

    const card = screen.getAllByRole('button', { name: 'Carta virada' })[0];
    const footer = card.closest('.fixed');
    expect(footer).not.toBeNull();

    // Todas as cartas do tabuleiro estão dentro do mesmo footer fixo.
    const inFooter = within(footer as HTMLElement).getAllByRole('button', { name: 'Carta virada' });
    expect(inFooter).toHaveLength(words.length * 2);
  });

  it('fora do modo rodapé fixo, as cartas NÃO ficam em footer fixo (sem regressão)', () => {
    renderContent({ count: 5, isFixedFooter: false });

    const card = screen.getAllByRole('button', { name: 'Carta virada' })[0];
    expect(card.closest('.fixed')).toBeNull();
  });
});
