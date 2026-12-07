import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = { user: null, loading: false };
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/lib/supabase/client', () => ({ supabase: { auth: { updateUser: vi.fn() } } }));

import RedefinirSenhaLogadoPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /perfil/senha', () => {
  it('redireciona para /login sem usuário', () => {
    render(<RedefinirSenhaLogadoPage />);
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('renderiza o formulário de nova senha para usuário logado', () => {
    authState.user = { id: 'u1' };
    render(<RedefinirSenhaLogadoPage />);
    expect(screen.getByRole('heading', { name: /Redefinir senha/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Nova senha')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmar nova senha')).toBeInTheDocument();
  });
});
