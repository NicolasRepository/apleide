import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const authState: { user: unknown; profile: unknown; loading: boolean } = {
  user: null,
  profile: null,
  loading: false,
};
const { push, toastSuccess, toastError } = vi.hoisted(() => ({
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, profile: authState.profile, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));

import AdminFeedbackPage from './page';

const originalFetch = global.fetch;

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
  toastSuccess.mockClear();
  toastError.mockClear();
  global.fetch = originalFetch;
});

describe('Página /admin/feedback', () => {
  it('redireciona para / quando o usuário não é admin', () => {
    authState.user = { id: 'u1' };
    authState.profile = { role: 'usuario_comum' };
    render(<AdminFeedbackPage />);
    expect(push).toHaveBeenCalledWith('/');
  });

  it('renderiza a tabela de feedbacks para um admin', async () => {
    authState.user = { id: 'admin-1' };
    authState.profile = { role: 'usuario_admin' };
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        feedbacks: [
          {
            id: 'f1',
            user_id: 'u2',
            submitter_name: 'Fulano',
            submitter_email: 'x@y.com',
            category: 'sugestao',
            message: 'ótima ideia',
            attachment_path: null,
            attachment_mime: null,
            status: 'novo',
            created_at: '2026-01-01',
          },
        ],
      }),
    })) as unknown as typeof fetch;

    render(<AdminFeedbackPage />);
    expect(screen.getByRole('heading', { name: /Feedbacks/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Fulano')).toBeInTheDocument());
    expect(screen.getByText('x@y.com')).toBeInTheDocument();
    expect(screen.getByText('ótima ideia')).toBeInTheDocument();
  });

  it('renderiza a mensagem como texto escapado (não como HTML cru)', async () => {
    authState.user = { id: 'admin-1' };
    authState.profile = { role: 'usuario_admin' };
    const payload = '<img src=x onerror=alert(1)>';
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        feedbacks: [
          {
            id: 'f2',
            user_id: 'u3',
            submitter_name: null,
            submitter_email: 'z@y.com',
            category: 'bug',
            message: payload,
            attachment_path: null,
            attachment_mime: null,
            status: 'novo',
            created_at: '2026-01-02',
          },
        ],
      }),
    })) as unknown as typeof fetch;

    render(<AdminFeedbackPage />);
    // O texto aparece literalmente (React escapou); nenhuma tag <img> é criada.
    const cell = await screen.findByText(payload);
    expect(cell).toBeInTheDocument();
    expect(cell.querySelector('img')).toBeNull();
  });
});
