import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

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
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 'tok' } } })) },
  },
}));

import AdminPage from './page';

const originalFetch = global.fetch;

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /admin', () => {
  it('redireciona para / quando o usuário não é admin', () => {
    authState.user = { id: 'u1' };
    authState.profile = { role: 'usuario_comum' };
    render(<AdminPage />);
    expect(push).toHaveBeenCalledWith('/');
  });

  it('renderiza a tabela de usuários para um admin', async () => {
    authState.user = { id: 'admin-1' };
    authState.profile = { role: 'usuario_admin' };
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ users: [{ id: 'u2', email: 'x@y.com', full_name: 'Fulano', role: 'usuario_comum', created_at: '2026-01-01' }] }),
    })) as unknown as typeof fetch;

    render(<AdminPage />);
    expect(screen.getByRole('heading', { name: /Administração de Usuários/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('x@y.com')).toBeInTheDocument());
    global.fetch = originalFetch;
  });
});
