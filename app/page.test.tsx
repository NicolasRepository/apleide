import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown } = { user: null };

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user }),
}));
vi.mock('@/hooks/use-games', () => ({
  useGames: () => ({ games: [], loading: false }),
}));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('@/components/site/ScrollSpySidebar', () => ({ ScrollSpySidebar: () => null }));

import HomePage from './page';

beforeEach(() => {
  authState.user = null;
});

describe('Página / (home)', () => {
  it('renderiza o hero e, deslogado, o CTA aponta para /cadastro', () => {
    authState.user = null;
    render(<HomePage />);
    expect(screen.getByRole('heading', { name: /Jogos educacionais/i })).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: /Começar Agora/i });
    expect(cta).toHaveAttribute('href', '/cadastro');
  });

  it('logado, o CTA principal aponta para /dashboard', () => {
    authState.user = { id: 'u1' };
    render(<HomePage />);
    const cta = screen.getByRole('link', { name: /Ir para os Jogos/i });
    expect(cta).toHaveAttribute('href', '/dashboard');
  });
});
