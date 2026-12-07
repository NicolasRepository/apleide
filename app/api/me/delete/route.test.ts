// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  deleteError: unknown;
} = { caller: null, deleteError: null };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    auth: {
      admin: {
        deleteUser: vi.fn(async () => ({ data: {}, error: state.deleteError })),
      },
    },
  })),
}));

import { DELETE, POST } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/me/delete';

beforeEach(() => {
  state.caller = null;
  state.deleteError = null;
});

describe('DELETE /api/me/delete', () => {
  it('retorna 401 quando não há usuário autenticado', async () => {
    const res = await DELETE(makeRequest(URL, { method: 'DELETE' }) as never);
    expect(res.status).toBe(401);
  });

  it('retorna 200 ao apagar a própria conta', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }) as never);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('retorna 500 quando a exclusão falha', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    state.deleteError = { message: 'falha' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }) as never);
    expect(res.status).toBe(500);
  });

  it('POST também aciona a exclusão (mesmo handler)', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await POST(makeRequest(URL, { method: 'POST', token: 't' }) as never);
    expect(res.status).toBe(200);
  });
});
