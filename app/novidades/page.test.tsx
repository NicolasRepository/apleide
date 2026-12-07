import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { novidades } from '@/lib/novidades';

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import NovidadesPage from './page';

describe('Página /novidades', () => {
  it('renderiza o título e lista todas as entradas de lib/novidades', () => {
    render(<NovidadesPage />);
    expect(screen.getByRole('heading', { name: 'Novidades' })).toBeInTheDocument();
    for (const n of novidades) {
      expect(screen.getByRole('heading', { name: n.titulo })).toBeInTheDocument();
    }
  });
});
