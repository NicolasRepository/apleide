import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 'tok' } } })) },
  },
}));

// Isola a página do DashboardClient: aqui testamos o carregamento de dados via
// /api/dashboard. O conteúdo do catálogo é coberto no teste do DashboardClient.
vi.mock('./DashboardClient', () => ({
  DashboardClient: (props: { dataLoading: boolean; loadError: boolean; games: unknown[] }) => (
    <div data-testid="dashboard-client" data-loading={String(props.dataLoading)} data-error={String(props.loadError)}>
      {props.games.length} jogos
    </div>
  ),
}));

import DashboardPage from './page';

const originalFetch = global.fetch;

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('Página /dashboard', () => {
  it('busca o catálogo em /api/dashboard e repassa ao DashboardClient', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ games: [{ id: 'g1' }], songsCount: 1, lotoWordsCount: 2 }),
    })) as unknown as typeof fetch;

    render(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByTestId('dashboard-client')).toHaveAttribute('data-loading', 'false');
    });
    expect(screen.getByTestId('dashboard-client')).toHaveTextContent('1 jogos');
    global.fetch = originalFetch;
  });

  it('marca loadError quando a resposta não é ok', async () => {
    global.fetch = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({}),
    })) as unknown as typeof fetch;

    render(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByTestId('dashboard-client')).toHaveAttribute('data-error', 'true');
    });
    global.fetch = originalFetch;
  });
});
