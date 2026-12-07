import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
const signInWithOtp = vi.fn();
vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { signInWithOtp: (...args: unknown[]) => signInWithOtp(...args) } },
}));

import RecuperarSenhaPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
  signInWithOtp.mockReset();
  signInWithOtp.mockResolvedValue({ error: null });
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

  it('dispara signInWithOtp (OTP de recuperação) com shouldCreateUser:false e não resetPasswordForEmail', async () => {
    render(<RecuperarSenhaPage />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'maria@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar código/i }));

    await waitFor(() => expect(signInWithOtp).toHaveBeenCalledTimes(1));

    expect(signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'maria@example.com',
        options: expect.objectContaining({ shouldCreateUser: false }),
      })
    );

    // Mensagem de sucesso segura contra enumeração permanece.
    expect(
      await screen.findByText(/Se o email existir, enviamos um código/i)
    ).toBeInTheDocument();
  });
});
