// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: {
  caller: { id: string; role: string } | null;
  row: { attachment_path: string | null } | null;
  rowError: unknown;
  signedUrl: string | null;
  signedError: unknown;
  lastSignPath: string | null;
  lastSignExpiry: number | null;
  lastSignOpts: { download?: boolean } | undefined;
} = {
  caller: null,
  row: { attachment_path: 'abc.pdf' },
  rowError: null,
  signedUrl: 'https://signed.test/feedback-anexos/abc.pdf?token=xyz',
  signedError: null,
  lastSignPath: null,
  lastSignExpiry: null,
  lastSignOpts: undefined,
};

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: state.row, error: state.rowError });
      return chain;
    },
    storage: {
      from: () => ({
        createSignedUrl: (path: string, expiry: number, opts?: { download?: boolean }) => {
          state.lastSignPath = path;
          state.lastSignExpiry = expiry;
          state.lastSignOpts = opts;
          return Promise.resolve({
            data: state.signedUrl ? { signedUrl: state.signedUrl } : null,
            error: state.signedError,
          });
        },
      }),
    },
  })),
}));

import { GET } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/admin/feedback/f1/anexo';
const params = { params: { id: 'f1' } };

beforeEach(() => {
  state.caller = null;
  state.row = { attachment_path: 'abc.pdf' };
  state.rowError = null;
  state.signedUrl = 'https://signed.test/feedback-anexos/abc.pdf?token=xyz';
  state.signedError = null;
  state.lastSignPath = null;
  state.lastSignExpiry = null;
  state.lastSignOpts = undefined;
});

describe('GET /api/admin/feedback/[id]/anexo', () => {
  it('retorna 403 para não-admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await GET(makeRequest(URL, { token: 't' }), params);
    expect(res.status).toBe(403);
  });

  it('retorna 404 quando a linha não tem anexo', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.row = { attachment_path: null };
    const res = await GET(makeRequest(URL, { token: 't' }), params);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('Anexo não encontrado');
  });

  it('retorna 200 com URL assinada de download de vida curta para o admin', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    const res = await GET(makeRequest(URL, { token: 't' }), params);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.url).toBe('https://signed.test/feedback-anexos/abc.pdf?token=xyz');
    // Download disposition + expiração curta neutralizam PDFs com script.
    expect(state.lastSignPath).toBe('abc.pdf');
    expect(state.lastSignExpiry).toBe(60);
    expect(state.lastSignOpts).toEqual({ download: true });
  });

  it('retorna 500 genérico sem vazar o erro do provedor ao gerar a URL', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.signedUrl = null;
    state.signedError = { message: 'constraint xyz violated' };
    const res = await GET(makeRequest(URL, { token: 't' }), params);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao gerar o link do anexo');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });

  it('retorna 500 genérico quando a leitura da linha falha', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.rowError = { message: 'db down' };
    const res = await GET(makeRequest(URL, { token: 't' }), params);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao gerar o link do anexo');
    expect(json.error).not.toContain('db down');
    errorSpy.mockRestore();
  });
});
