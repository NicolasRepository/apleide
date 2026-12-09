import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();
const signUp = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading, signUp }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));

import CadastroPage from './page';

const originalFetch = global.fetch;

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
  signUp.mockReset();
});

afterEach(() => {
  global.fetch = originalFetch;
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

  it('cadastro de professor notifica o administrador e mostra copy honesta', async () => {
    const user = userEvent.setup();
    signUp.mockResolvedValue({ error: null, pendingProfessor: true, needsEmailConfirmation: true });
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }) as Response);
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<CadastroPage />);

    await user.type(screen.getByLabelText('Nome completo'), 'Prof Teste');
    await user.type(screen.getByLabelText('Email'), 'prof@exemplo.com');
    await user.type(screen.getByLabelText('Senha'), 'senha123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'senha123');
    await user.click(screen.getByText('Professor'));
    await user.click(screen.getByRole('button', { name: /Criar Conta Grátis/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/cadastro/notificar-professor',
        expect.objectContaining({ method: 'POST' })
      );
    });

    expect(await screen.findByText(/Confirme seu e-mail/i)).toBeInTheDocument();
    expect(screen.getByText(/avisamos o responsável pelo site/i)).toBeInTheDocument();
    expect(screen.queryByText(/Enviamos um e-mail de aprovação para você/i)).not.toBeInTheDocument();
  });
});
