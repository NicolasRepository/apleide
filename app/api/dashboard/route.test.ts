// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  user: { id: string } | null;
  gamesError: unknown;
} = { user: null, gamesError: null };

function makeFakeClient() {
  return {
    auth: {
      getUser: vi.fn().mockImplementation(() =>
        Promise.resolve({ data: { user: state.user }, error: null })
      ),
    },
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      // games usa .order(); as contagens usam head/count via select().
      chain.order = () =>
        Promise.resolve({
          data: state.gamesError ? null : [{ id: 'g1', title: 'Forca' }],
          error: table === 'games' ? state.gamesError : null,
        });
      // Para songs/lotoleitura_words a cadeia é await direto após select().
      chain.then = (resolve: (v: unknown) => unknown) =>
        resolve({ data: [], error: null, count: 3 });
      return chain;
    },
  };
}

vi.mock('@supabase/supabase-js', () => {
  return { createClient: () => makeFakeClient() };
});

// Caminho cookie (sem Bearer): createSupabaseServerClient devolve o mesmo
// client fake, controlado pelo mesmo `state`. Assim o caminho de visitante
// (sem token) valida a sessão pelo cookie e, sem usuário, segue anônimo.
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => makeFakeClient()),
}));

import { GET } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/dashboard';

beforeEach(() => {
  state.user = null;
  state.gamesError = null;
});

describe('GET /api/dashboard', () => {
  it('visitante (sem token): devolve o catálogo público', async () => {
    const res = await GET(makeRequest(URL));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.games)).toBe(true);
    expect(json.songsCount).toBe(3);
    expect(json.lotoWordsCount).toBe(3);
  });

  it('token inválido: cai no caminho anônimo e ainda devolve 200', async () => {
    state.user = null; // getUser não devolve usuário
    const res = await GET(makeRequest(URL, { token: 'invalido' }));
    expect(res.status).toBe(200);
  });

  it('token válido: devolve o catálogo', async () => {
    state.user = { id: 'user-1' };
    const res = await GET(makeRequest(URL, { token: 'valido' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.games).toHaveLength(1);
  });

  it('retorna 500 quando a leitura dos jogos falha', async () => {
    state.gamesError = { message: 'erro de leitura' };
    const res = await GET(makeRequest(URL));
    expect(res.status).toBe(500);
  });
});
