import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; profile: unknown; loading: boolean } = {
  user: null,
  profile: null,
  loading: false,
};
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: authState.user,
    profile: authState.profile,
    loading: authState.loading,
    refreshProfile: vi.fn(),
  }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/lib/supabase/client', () => ({ supabase: { auth: { updateUser: vi.fn() } } }));

import AlterarNomePage from './page';

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /perfil/nome', () => {
  it('redireciona para /login sem usuário', () => {
    render(<AlterarNomePage />);
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('renderiza o formulário com o nome atual preenchido', () => {
    authState.user = { id: 'u1' };
    authState.profile = { full_name: 'Ana Lima' };
    render(<AlterarNomePage />);
    expect(screen.getByRole('heading', { name: /Alterar nome/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Lima');
  });
});
