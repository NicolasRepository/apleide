// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: { user: { id: string } | null; profile: unknown } = {
  user: null,
  profile: null,
};

// A rota autentica via createSupabaseServerClient (client baseado em cookie).
// Mockamos esse módulo para controlar o usuário/perfil retornados.
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({ data: { user: state.user }, error: null })),
    },
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: state.profile, error: null });
      return chain;
    },
  })),
}));

import { GET } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/me';

beforeEach(() => {
  state.user = null;
  state.profile = null;
});

describe('GET /api/me', () => {
  it('retorna 401 sem usuário autenticado', async () => {
    const res = await GET(makeRequest(URL) as never);
    expect(res.status).toBe(401);
  });

  it('retorna 200 com o perfil do usuário autenticado', async () => {
    state.user = { id: 'user-1' };
    state.profile = { id: 'user-1', email: 'a@b.com', role: 'usuario_comum' };
    const res = await GET(makeRequest(URL, { token: 't' }) as never);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.profile).toEqual(state.profile);
  });
});
