// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock do SDK do Supabase: a rota importa createClient de '@supabase/supabase-js'
// (caminho Bearer) e createSupabaseServerClient (caminho cookie, via
// '@supabase/ssr'). Ambos devolvem o MESMO client fake, então controlamos
// getUser (sessão) e as leituras/escritas por tabela a cada teste,
// independentemente de o teste usar Bearer ou cookie.
const state: {
  user: { id: string } | null;
  game: { id: string } | null;
  insertError: unknown;
} = { user: null, game: null, insertError: null };

function makeFakeClient() {
  return {
    auth: {
      getUser: vi.fn().mockImplementation(() =>
        Promise.resolve({ data: { user: state.user }, error: null })
      ),
    },
    from: (_table: string) => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: state.game, error: null });
      chain.insert = () => chain;
      chain.single = () =>
        Promise.resolve({
          data: state.insertError ? null : { id: 'progress-1' },
          error: state.insertError,
        });
      return chain;
    },
  };
}

vi.mock('@supabase/supabase-js', () => {
  return { createClient: () => makeFakeClient() };
});

// Caminho cookie (sem Bearer): createSupabaseServerClient devolve o mesmo
// client fake. Assim o teste "sem Bearer" exercita o fallback de cookie e
// continua retornando 401 quando não há usuário na sessão.
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => makeFakeClient()),
}));

import { POST } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/progress';

beforeEach(() => {
  state.user = null;
  state.game = null;
  state.insertError = null;
});

describe('POST /api/progress', () => {
  it('retorna 401 sem Bearer e sem sessão em cookie (caminho cookie, getUser vazio)', async () => {
    state.user = null;
    const res = await POST(
      makeRequest(URL, { method: 'POST', body: { gameSlug: 'forca', score: 10 } }) as never
    );
    expect(res.status).toBe(401);
  });

  it('retorna 200 pela sessão em cookie (sem Bearer) quando há usuário', async () => {
    state.user = { id: 'user-cookie' };
    state.game = { id: 'game-1' };
    const res = await POST(
      makeRequest(URL, {
        method: 'POST',
        body: { gameSlug: 'forca', score: 7, completed: true },
      }) as never
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  it('retorna 401 quando o token é inválido (getUser sem usuário)', async () => {
    state.user = null;
    const res = await POST(
      makeRequest(URL, {
        method: 'POST',
        token: 'token-invalido',
        body: { gameSlug: 'forca', score: 10 },
      }) as never
    );
    expect(res.status).toBe(401);
  });

  it('retorna 400 quando faltam gameSlug/score', async () => {
    state.user = { id: 'user-1' };
    const res = await POST(
      makeRequest(URL, { method: 'POST', token: 't', body: { score: 10 } }) as never
    );
    expect(res.status).toBe(400);
  });

  it('retorna 404 quando o jogo não existe', async () => {
    state.user = { id: 'user-1' };
    state.game = null;
    const res = await POST(
      makeRequest(URL, {
        method: 'POST',
        token: 't',
        body: { gameSlug: 'inexistente', score: 10 },
      }) as never
    );
    expect(res.status).toBe(404);
  });

  it('retorna 200 e salva o progresso com Bearer token válido (fix)', async () => {
    state.user = { id: 'user-1' };
    state.game = { id: 'game-1' };
    const res = await POST(
      makeRequest(URL, {
        method: 'POST',
        token: 'token-valido',
        body: { gameSlug: 'forca', score: 42, completed: true },
      }) as never
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toEqual({ id: 'progress-1' });
  });

  it('retorna 500 genérico quando o insert falha, sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.user = { id: 'user-1' };
    state.game = { id: 'game-1' };
    state.insertError = { message: 'constraint xyz violated' };
    const res = await POST(
      makeRequest(URL, {
        method: 'POST',
        token: 't',
        body: { gameSlug: 'forca', score: 1 },
      }) as never
    );
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao salvar o progresso');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
