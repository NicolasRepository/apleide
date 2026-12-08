import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { TrocaLetraVizinhancas } from '@/lib/types';

vi.mock('@/lib/audio', () => ({ playSound: vi.fn() }));

import { TrocaLetraContent } from './TrocaLetraContent';

// Mesmo grafo curado usado nos demais testes (palavra 'pato').
const vizinhancas: TrocaLetraVizinhancas = {
  pato: ['gato', 'rato', 'pata'],
  gato: ['pato', 'rato'],
  rato: ['pato', 'gato', 'ramo'],
  ramo: ['rato', 'remo'],
  remo: ['ramo'],
  pata: ['pato'],
};

function renderFixed() {
  return render(
    <TrocaLetraContent
      palavraInicial="pato"
      tamanhoAlvo={4}
      vizinhancas={vizinhancas}
      isHighContrast={false}
      isFixedFooter={true}
      isLousa={true}
      addScore={vi.fn()}
      complete={vi.fn()}
    />
  );
}

describe('TrocaLetraContent (rodapé fixo)', () => {
  it('renderiza o seletor de posição interativo DENTRO do GameFooterBar', () => {
    renderFixed();

    // No modo fixo o GameFooterBar usa position:fixed. Ele é o ancestral estável
    // que agrupa o teclado virtual e o seletor de posição interativo.
    const group = screen.getByLabelText('Palavra atual');
    const footer = group.closest('.fixed');
    expect(footer).not.toBeNull();

    // O mesmo footer precisa conter o teclado virtual (ex.: a tecla 'Q'),
    // provando por relação DOM que o alvo interativo está ao alcance no rodapé.
    expect(within(footer as HTMLElement).getByRole('button', { name: /^Q$/ })).toBeInTheDocument();

    // O grupo interativo expõe caixas clicáveis (role=button) para cada letra.
    const boxes = within(group).getAllByRole('button');
    expect(boxes).toHaveLength('pato'.length);
    expect(boxes[0]).toHaveAttribute('aria-label', 'Posição 1, letra P');
  });

  it('mantém exatamente um elemento interativo com aria-label "Palavra atual"', () => {
    renderFixed();
    expect(screen.getAllByLabelText('Palavra atual')).toHaveLength(1);
  });
});
