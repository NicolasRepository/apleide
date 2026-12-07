import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading, signUp: vi.fn() }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));

import CadastroPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /cadastro', () => {
  it('renderiza o formulário de cadastro com escolha de tipo de conta', () => {
    render(<CadastroPage />);
    expect(screen.getByRole('heading', { name: /Criar conta grátis/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome completo')).toBeInTheDocument();
    expect(screen.getByText('Aluno')).toBeInTheDocument();
    expect(screen.getByText('Professor')).toBeInTheDocument();
  });

  it('redireciona usuário logado para /dashboard', () => {
    authState.user = { id: 'u1' };
    render(<CadastroPage />);
    expect(push).toHaveBeenCalledWith('/dashboard');
  });
});
