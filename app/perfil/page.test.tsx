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
    signOut: vi.fn(),
  }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));

import PerfilPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /perfil', () => {
  it('redireciona para /login quando não há usuário', () => {
    authState.user = null;
    authState.loading = false;
    render(<PerfilPage />);
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('renderiza os dados do perfil e as opções de configuração', () => {
    authState.user = { id: 'u1' };
    authState.profile = { full_name: 'João Souza', email: 'joao@x.com', role: 'usuario_comum' };
    render(<PerfilPage />);
    expect(screen.getByRole('heading', { name: 'João Souza' })).toBeInTheDocument();
    expect(screen.getByText('Alterar nome')).toBeInTheDocument();
    expect(screen.getByText('Trocar email')).toBeInTheDocument();
    expect(screen.getByText('Redefinir senha')).toBeInTheDocument();
    // "Apagar minha conta" aparece como rótulo (<p>) e como botão de ação;
    // miramos no botão, que é o elemento acionável relevante.
    expect(
      screen.getByRole('button', { name: 'Apagar minha conta' })
    ).toBeInTheDocument();
  });
});
