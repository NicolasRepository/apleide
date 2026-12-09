import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));

import { FeedbackPanel } from './FeedbackPanel';

const originalFetch = global.fetch;

function mockFeedbacks(feedbacks: unknown[]) {
  global.fetch = vi.fn(async () => ({
    ok: true,
    json: async () => ({ feedbacks }),
  })) as unknown as typeof fetch;
}

beforeEach(() => {
  toastSuccess.mockClear();
  toastError.mockClear();
  global.fetch = originalFetch;
});

describe('FeedbackPanel', () => {
  it('renderiza a listagem de feedbacks com título e mensagem', async () => {
    mockFeedbacks([
      {
        id: 'f1',
        user_id: 'u2',
        submitter_name: 'Fulano',
        submitter_email: 'x@y.com',
        category: 'sugestao',
        title: 'Minha sugestão',
        message: 'ótima ideia',
        attachment_path: null,
        attachment_mime: null,
        status: 'novo',
        created_at: '2026-01-01',
      },
    ]);

    render(<FeedbackPanel />);
    await waitFor(() => expect(screen.getByText('Minha sugestão')).toBeInTheDocument());
    expect(screen.getByText('ótima ideia')).toBeInTheDocument();
    expect(screen.getByText(/x@y.com/)).toBeInTheDocument();
  });

  it('renderiza título e mensagem como texto escapado (não como HTML cru)', async () => {
    const payload = '<img src=x onerror=alert(1)>';
    mockFeedbacks([
      {
        id: 'f2',
        user_id: 'u3',
        submitter_name: null,
        submitter_email: 'z@y.com',
        category: 'bug',
        title: payload,
        message: payload,
        attachment_path: null,
        attachment_mime: null,
        status: 'novo',
        created_at: '2026-01-02',
      },
    ]);

    render(<FeedbackPanel />);
    // O texto aparece literalmente (React escapou); nenhuma tag <img> é criada.
    const matches = await screen.findAllByText(payload);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    for (const el of matches) {
      expect(el.querySelector('img')).toBeNull();
    }
  });

  it('filtra a listagem por status no cliente (padrão Todos)', async () => {
    mockFeedbacks([
      {
        id: 'f1',
        user_id: 'u2',
        submitter_name: 'Novo User',
        submitter_email: 'novo@y.com',
        category: 'sugestao',
        title: 'Feedback novo',
        message: 'msg novo',
        attachment_path: null,
        attachment_mime: null,
        status: 'novo',
        created_at: '2026-01-01',
      },
      {
        id: 'f2',
        user_id: 'u3',
        submitter_name: 'Resolvido User',
        submitter_email: 'resolvido@y.com',
        category: 'bug',
        title: 'Feedback resolvido',
        message: 'msg resolvido',
        attachment_path: null,
        attachment_mime: null,
        status: 'resolvido',
        created_at: '2026-01-02',
      },
    ]);

    render(<FeedbackPanel />);
    // Padrão 'Todos': ambos aparecem.
    await waitFor(() => expect(screen.getByText('Feedback novo')).toBeInTheDocument());
    expect(screen.getByText('Feedback resolvido')).toBeInTheDocument();
  });
});
