// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  updateError: unknown;
} = { caller: null, updateError: null };

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    auth: {
      admin: {
        updateUserById: vi.fn(async () => ({ error: state.updateError })),
      },
    },
  })),
}));

import { POST } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/users/target-1/password';
const params = { params: { id: 'target-1' } };

beforeEach(() => {
  state.caller = null;
  state.updateError = null;
});

describe('POST /api/admin/users/[id]/password', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(
      makeRequest(URL, { method: 'POST', token: 't', body: { password: 'novaSenha' } }),
      params
    );
    expect(res.status).toBe(403);
  });

  it('retorna 400 para senha curta (< 6)', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await POST(
      makeRequest(URL, { method: 'POST', token: 't', body: { password: '123' } }),
      params
    );
    expect(res.status).toBe(400);
  });

  it('retorna 200 ao redefinir uma senha válida', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await POST(
      makeRequest(URL, { method: 'POST', token: 't', body: { password: 'senhaForte123' } }),
      params
    );
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('retorna 500 quando a atualização falha', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.updateError = { message: 'falha' };
    const res = await POST(
      makeRequest(URL, { method: 'POST', token: 't', body: { password: 'senhaForte123' } }),
      params
    );
    expect(res.status).toBe(500);
  });
});
