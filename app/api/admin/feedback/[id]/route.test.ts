// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  updateError: unknown;
  // Linhas afetadas pelo UPDATE (retorno do .select('id')). Por padrão 1 linha
  // (sucesso); vazio simula id inexistente (404).
  updateData: Array<{ id: string }> | null;
  lastUpdate: Record<string, unknown> | null;
} = { caller: null, updateError: null, updateData: [{ id: 'f1' }], lastUpdate: null };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.update = (values: Record<string, unknown>) => {
        state.lastUpdate = values;
        return chain;
      };
      chain.eq = () => chain;
      // update().eq().select('id') é "awaited": devolve { data, error }.
      chain.select = () =>
        Promise.resolve({ data: state.updateData, error: state.updateError });
      return chain;
    },
  })),
}));

import { PATCH } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/feedback/f1';
const params = { params: { id: 'f1' } };

beforeEach(() => {
  state.caller = null;
  state.updateError = null;
  state.updateData = [{ id: 'f1' }];
  state.lastUpdate = null;
});

describe('PATCH /api/admin/feedback/[id]', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { status: 'lido' } }) as never,
      params
    );
    expect(res.status).toBe(403);
    expect(state.lastUpdate).toBeNull();
  });

  it('retorna 403 para requisição cross-site', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, {
        method: 'PATCH',
        token: 't',
        body: { status: 'lido' },
        headers: { 'sec-fetch-site': 'cross-site' },
      }) as never,
      params
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Origem não permitida');
    expect(state.lastUpdate).toBeNull();
  });

  it('retorna 400 para status inválido', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { status: 'arquivado' } }) as never,
      params
    );
    expect(res.status).toBe(400);
    expect(state.lastUpdate).toBeNull();
  });

  it('retorna 200 ao mudar para um status válido', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { status: 'resolvido' } }) as never,
      params
    );
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
    expect(state.lastUpdate).toEqual({ status: 'resolvido' });
  });

  it('retorna 404 quando o id não existe (nenhuma linha afetada)', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.updateData = []; // UPDATE casou zero linhas
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { status: 'lido' } }) as never,
      params
    );
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('Feedback não encontrado');
    // O UPDATE foi tentado, mas não encontrou linha.
    expect(state.lastUpdate).toEqual({ status: 'lido' });
  });

  it('retorna 500 genérico sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.updateError = { message: 'constraint xyz violated' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { status: 'lido' } }) as never,
      params
    );
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao atualizar o feedback');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
