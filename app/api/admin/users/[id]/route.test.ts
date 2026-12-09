// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  updateError: unknown;
  deleteError: unknown;
} = { caller: null, updateError: null, deleteError: null };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.update = () => chain;
      // update().eq() é "awaited" direto: devolve { error }.
      chain.eq = () => Promise.resolve({ error: state.updateError });
      return chain;
    },
    auth: {
      admin: {
        deleteUser: vi.fn(async () => ({ error: state.deleteError })),
      },
    },
  })),
}));

import { PATCH, DELETE } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/users/target-1';
const params = { params: { id: 'target-1' } };

beforeEach(() => {
  state.caller = null;
  state.updateError = null;
  state.deleteError = null;
});

describe('PATCH /api/admin/users/[id]', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { role: 'usuario_comum' } }),
      params
    );
    expect(res.status).toBe(403);
  });

  it('retorna 400 para role inválida', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { role: 'super_hacker' } }),
      params
    );
    expect(res.status).toBe(400);
  });

  it('retorna 200 no caminho de aprovação (approve: true)', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { approve: true } }),
      params
    );
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('retorna 200 ao trocar a role por uma válida', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { role: 'usuario_autorizado' } }),
      params
    );
    expect(res.status).toBe(200);
  });

  it('retorna 500 genérico na troca de role sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.updateError = { message: 'constraint xyz violated' };
    const res = await PATCH(
      makeRequest(URL, { method: 'PATCH', token: 't', body: { role: 'usuario_autorizado' } }),
      params
    );
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao atualizar usuário');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});

describe('DELETE /api/admin/users/[id]', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }), params);
    expect(res.status).toBe(403);
  });

  it('retorna 400 quando o admin tenta apagar a própria conta', async () => {
    state.caller = { id: 'target-1', role: 'usuario_admin' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }), params);
    expect(res.status).toBe(400);
  });

  it('retorna 200 ao apagar outra conta', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }), params);
    expect(res.status).toBe(200);
  });

  it('retorna 500 genérico na exclusão sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.deleteError = { message: 'constraint xyz violated' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }), params);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao remover usuário');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
