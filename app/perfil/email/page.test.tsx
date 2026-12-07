import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; profile: unknown; loading: boolean } = {
  user: null,
  profile: null,
  loading: false,
};
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, profile: authState.profile, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/lib/supabase/client', () => ({ supabase: { auth: { updateUser: vi.fn() } } }));

import TrocarEmailPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /perfil/email', () => {
  it('redireciona para /login sem usuário', () => {
    render(<TrocarEmailPage />);
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('renderiza o formulário de troca de email e o email atual', () => {
    authState.user = { id: 'u1' };
    authState.profile = { email: 'atual@x.com' };
    render(<TrocarEmailPage />);
    expect(screen.getByRole('heading', { name: /Trocar email/i })).toBeInTheDocument();
    expect(screen.getByText('atual@x.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Novo email')).toBeInTheDocument();
  });
});
