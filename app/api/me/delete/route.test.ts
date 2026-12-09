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

import * as route from './route';
import { DELETE } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/me/delete';

beforeEach(() => {
  state.caller = null;
  state.deleteError = null;
});

describe('DELETE /api/me/delete', () => {
  it('não expõe o handler POST (vetor CSRF removido)', () => {
    expect((route as Record<string, unknown>).POST).toBeUndefined();
  });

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

  it('retorna 403 quando Sec-Fetch-Site indica requisição cross-site', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await DELETE(
      makeRequest(URL, {
        method: 'DELETE',
        token: 't',
        headers: { 'sec-fetch-site': 'cross-site' },
      }) as never
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Origem não permitida');
  });

  it('retorna 403 quando o Origin diverge da origem da requisição', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await DELETE(
      makeRequest(URL, {
        method: 'DELETE',
        token: 't',
        headers: { origin: 'http://evil.example' },
      }) as never
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Origem não permitida');
  });

  it('retorna 200 com Sec-Fetch-Site same-origin e Origin correspondente', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await DELETE(
      makeRequest(URL, {
        method: 'DELETE',
        token: 't',
        headers: { 'sec-fetch-site': 'same-origin', origin: 'http://localhost' },
      }) as never
    );
    expect(res.status).toBe(200);
  });

  it('retorna 200 sem Origin nem Sec-Fetch-Site (fetch same-origin legítimo)', async () => {
    state.caller = { id: 'user-1', role: 'usuario_comum' };
    const res = await DELETE(makeRequest(URL, { method: 'DELETE', token: 't' }) as never);
    expect(res.status).toBe(200);
  });
});
