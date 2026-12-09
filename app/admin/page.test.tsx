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
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 'tok' } } })) },
  },
}));

import AdminPage from './page';

const originalFetch = global.fetch;

// Responde às duas chamadas disparadas no mount: a lista de usuários e a de
// feedbacks (esta última vinda do FeedbackPanel dentro da aba Feedbacks).
function mockAdminFetch(users: unknown[], feedbacks: unknown[]) {
  global.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/api/admin/feedback')) {
      return { ok: true, json: async () => ({ feedbacks }) };
    }
    return { ok: true, json: async () => ({ users }) };
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
  global.fetch = originalFetch;
});

describe('Página /admin', () => {
  it('redireciona para / quando o usuário não é admin', () => {
    authState.user = { id: 'u1' };
    authState.profile = { role: 'usuario_comum' };
    render(<AdminPage />);
    expect(push).toHaveBeenCalledWith('/');
  });

  it('renderiza as abas e a tabela de usuários para um admin', async () => {
    authState.user = { id: 'admin-1' };
    authState.profile = { role: 'usuario_admin' };
    mockAdminFetch(
      [{ id: 'u2', email: 'x@y.com', full_name: 'Fulano', role: 'usuario_comum', created_at: '2026-01-01' }],
      []
    );

    render(<AdminPage />);
    expect(screen.getByRole('heading', { name: /Administração/i })).toBeInTheDocument();
    // As duas abas existem (Usuários e Feedbacks).
    expect(screen.getByRole('tab', { name: /Usuários/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Feedbacks/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('x@y.com')).toBeInTheDocument());

    global.fetch = originalFetch;
  });
});
