// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  listResult: { data?: unknown; error?: unknown };
} = { caller: null, listResult: { data: [], error: null } };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.order = () => Promise.resolve(state.listResult);
      return chain;
    },
  })),
}));

import { GET } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/users';

beforeEach(() => {
  state.caller = null;
  state.listResult = { data: [], error: null };
});

describe('GET /api/admin/users', () => {
  it('retorna 403 quando o chamador não é admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(403);
  });

  it('retorna 403 quando não há chamador autenticado', async () => {
    state.caller = null;
    const res = await GET(makeRequest(URL));
    expect(res.status).toBe(403);
  });

  it('retorna 200 com a lista de usuários para um admin', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.listResult = { data: [{ id: 'u1', email: 'a@b.com' }], error: null };
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.users).toHaveLength(1);
  });

  it('retorna 500 com mensagem genérica e sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.listResult = { data: null, error: { message: 'constraint xyz violated' } };
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao carregar usuários');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
