import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading, signIn: vi.fn() }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));

import LoginPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /login', () => {
  it('renderiza o formulário de login', () => {
    render(<LoginPage />);
    expect(screen.getByRole('heading', { name: /Bem-vindo de volta/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Entrar/i })).toBeInTheDocument();
  });

  it('redireciona para /dashboard quando já existe usuário logado', () => {
    authState.user = { id: 'u1' };
    render(<LoginPage />);
    expect(push).toHaveBeenCalledWith('/dashboard');
  });
});
