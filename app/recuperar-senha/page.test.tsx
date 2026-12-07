import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { resetPasswordForEmail: vi.fn() } },
}));

import RecuperarSenhaPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /recuperar-senha', () => {
  it('renderiza o formulário de recuperação de senha', () => {
    render(<RecuperarSenhaPage />);
    expect(screen.getByRole('heading', { name: /Recuperar senha/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    // O fluxo agora envia um código (OTP), não mais um link clicável.
    expect(screen.getByRole('button', { name: /Enviar código/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar link/i })).not.toBeInTheDocument();
  });

  it('redireciona usuário logado para /dashboard', () => {
    authState.user = { id: 'u1' };
    render(<RecuperarSenhaPage />);
    expect(push).toHaveBeenCalledWith('/dashboard');
  });
});
