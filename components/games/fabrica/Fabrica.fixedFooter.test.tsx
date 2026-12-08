import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { FabricaMonte } from '@/lib/types';

vi.mock('@/lib/audio', () => ({ playSound: vi.fn() }));

import { FabricaContent } from './FabricaContent';

// Mesmo monte curado usado nos demais testes: letras "casa" com lista fechada
// { casa, asa, saca }.
const monte: FabricaMonte = {
  id: 'm1',
  letras: 'casa',
  rotulo: 'casa',
  created_at: '',
  palavras: ['casa', 'asa', 'saca'],
};

function renderFixed() {
  return render(
    <FabricaContent
      monte={monte}
      isHighContrast={false}
      isFixedFooter={true}
      isLousa={true}
      addScore={vi.fn()}
      complete={vi.fn()}
    />
  );
}

describe('FabricaContent (rodapé fixo)', () => {
  it('renderiza Monte e Bandeja interativos DENTRO do GameFooterBar', () => {
    renderFixed();

    // No modo fixo o GameFooterBar usa position:fixed. Ele é o ancestral estável
    // que agrupa os botões de ação e os grupos interativos (monte e bandeja).
    const pile = screen.getByLabelText('Monte de letras');
    const footer = pile.closest('.fixed');
    expect(footer).not.toBeNull();

    // O mesmo footer precisa conter a Bandeja e os botões de ação, provando por
    // relação DOM que os alvos interativos estão ao alcance no rodapé.
    expect(within(footer as HTMLElement).getByLabelText('Bandeja de montagem')).toBeInTheDocument();
    expect(
      within(footer as HTMLElement).getByRole('button', { name: /Confirmar palavra/i })
    ).toBeInTheDocument();
    expect(
      within(footer as HTMLElement).getByRole('button', { name: /Encerrar rodada/i })
    ).toBeInTheDocument();

    // O monte expõe caixas clicáveis (role=button) para cada letra disponível.
    const tiles = within(pile).getAllByRole('button');
    expect(tiles.length).toBeGreaterThan(0);
  });

  it('o Mural (leitura) permanece no corpo, fora do footer', () => {
    renderFixed();

    const mural = screen.getByLabelText('Mural de palavras descobertas');
    expect(mural.closest('.fixed')).toBeNull();
  });

  it('mantém exatamente um "Monte de letras" e uma "Bandeja de montagem"', () => {
    renderFixed();
    expect(screen.getAllByLabelText('Monte de letras')).toHaveLength(1);
    expect(screen.getAllByLabelText('Bandeja de montagem')).toHaveLength(1);
  });
});
