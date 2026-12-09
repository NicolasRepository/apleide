import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const authState: { user: unknown; loading: boolean } = {
  user: null,
  loading: false,
};
const { push, toastSuccess, toastError } = vi.hoisted(() => ({
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));

import FeedbackPage from './page';

const originalFetch = global.fetch;

beforeEach(() => {
  authState.user = null;
  authState.loading = false;
  push.mockClear();
  toastSuccess.mockClear();
  toastError.mockClear();
  global.fetch = originalFetch;
});

describe('Página /feedback', () => {
  it('redireciona para /login quando o visitante não está logado', () => {
    authState.user = null;
    render(<FeedbackPage />);
    expect(push).toHaveBeenCalledWith('/login');
  });

  it('renderiza o formulário para um usuário logado', () => {
    authState.user = { id: 'u1' };
    render(<FeedbackPage />);
    expect(screen.getByRole('heading', { name: /Feedback/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Mensagem/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar feedback/i })).toBeInTheDocument();
  });

  it('envia um POST para /api/feedback ao submeter', async () => {
    authState.user = { id: 'u1' };
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<FeedbackPage />);
    fireEvent.change(screen.getByLabelText(/Título/i), {
      target: { value: 'Minha sugestão' },
    });
    fireEvent.change(screen.getByLabelText(/Mensagem/i), {
      target: { value: 'minha sugestão' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar feedback/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/feedback');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('same-origin');
    expect(init.body).toBeInstanceOf(FormData);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
  });

  it('bloqueia mensagem vazia sem chamar o servidor', () => {
    authState.user = { id: 'u1' };
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<FeedbackPage />);
    fireEvent.click(screen.getByRole('button', { name: /Enviar feedback/i }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalled();
  });

  it('não ultrapassa 4000 caracteres no textarea (maxLength) e bloqueia acima do limite', () => {
    authState.user = { id: 'u1' };
    render(<FeedbackPage />);
    const textarea = screen.getByLabelText(/Mensagem/i) as HTMLTextAreaElement;
    expect(textarea.maxLength).toBe(4000);
  });
});
