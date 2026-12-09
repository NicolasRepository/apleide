// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  listData: unknown;
  listError: unknown;
} = { caller: null, listData: [], listError: null };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      // select().order() é "awaited" direto: devolve { data, error }.
      chain.order = () => Promise.resolve({ data: state.listData, error: state.listError });
      return chain;
    },
  })),
}));

import { GET } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/feedback';

beforeEach(() => {
  state.caller = null;
  state.listData = [];
  state.listError = null;
});

describe('GET /api/admin/feedback', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(403);
  });

  it('retorna 403 quando não há perfil', async () => {
    state.caller = null;
    const res = await GET(makeRequest(URL, { token: null }));
    expect(res.status).toBe(403);
  });

  it('retorna 200 com a lista de feedbacks para o admin', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.listData = [
      { id: 'f1', category: 'bug', status: 'novo', submitter_name: 'Maria' },
      { id: 'f2', category: 'sugestao', status: 'lido', submitter_name: 'João' },
    ];
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.feedbacks).toHaveLength(2);
    expect(json.feedbacks[0].id).toBe('f1');
  });

  it('retorna 500 genérico sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.listError = { message: 'constraint xyz violated' };
    const res = await GET(makeRequest(URL, { token: 't' }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao carregar os feedbacks');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
