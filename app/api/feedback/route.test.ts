// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Estado controlado por teste: quem é o chamador, o snapshot do perfil e
// eventuais erros de storage/insert. A rota autoriza via getRequestProfile e
// grava via o cliente admin (service_role); o sharp também é mockado.
const state: {
  caller: { id: string; role: string; account_status?: string } | null;
  profile: { full_name: string | null; email: string | null } | null;
  profileError: unknown;
  uploadError: unknown;
  insertError: unknown;
  lastUploadPath: string | null;
  lastContentType: string | null;
  lastUploadBody: unknown;
  lastInsert: Record<string, unknown> | null;
  uploadCalls: number;
  sharpMetadata: { width?: number; height?: number };
  sharpThrows: boolean;
} = {
  caller: null,
  profile: { full_name: 'Maria Aluna', email: 'maria@test.dev' },
  profileError: null,
  uploadError: null,
  insertError: null,
  lastUploadPath: null,
  lastContentType: null,
  lastUploadBody: null,
  lastInsert: null,
  uploadCalls: 0,
  sharpMetadata: { width: 800, height: 600 },
  sharpThrows: false,
};

// Buffer sentinela devolvido pelo re-encode do sharp. Prova que é ELE que vai
// ao storage, e não os bytes originais.
const REENCODED = Buffer.from('reencoded-webp-bytes');

vi.mock('sharp', () => {
  const factory = vi.fn(() => {
    if (state.sharpThrows) {
      throw new Error('Input buffer contains unsupported image format');
    }
    const instance: {
      metadata: () => Promise<{ width?: number; height?: number }>;
      rotate: () => typeof instance;
      webp: () => typeof instance;
      toBuffer: () => Promise<Buffer>;
    } = {
      metadata: async () => {
        if (state.sharpThrows) throw new Error('metadata failed');
        return state.sharpMetadata;
      },
      rotate: () => instance,
      webp: () => instance,
      toBuffer: async () => {
        if (state.sharpThrows) throw new Error('toBuffer failed');
        return REENCODED;
      },
    };
    return instance;
  });
  return { default: factory };
});

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    storage: {
      from: () => ({
        upload: (path: string, bytes: unknown, opts?: { contentType?: string }) => {
          state.uploadCalls += 1;
          state.lastUploadPath = path;
          state.lastContentType = opts?.contentType ?? null;
          state.lastUploadBody = bytes;
          return Promise.resolve({ error: state.uploadError });
        },
      }),
    },
    from: (table: string) => {
      if (table === 'profiles') {
        const chain: Record<string, unknown> = {};
        chain.select = () => chain;
        chain.eq = () => chain;
        chain.maybeSingle = () =>
          Promise.resolve({ data: state.profile, error: state.profileError });
        return chain;
      }
      // feedback
      return {
        insert: (row: Record<string, unknown>) => {
          state.lastInsert = row;
          return Promise.resolve({ error: state.insertError });
        },
      };
    },
  })),
}));

import { POST } from './route';
import type { NextRequest } from 'next/server';

const URL = 'http://localhost/api/feedback';

// Assinaturas de bytes para os cenários.
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const PDF = new TextEncoder().encode('%PDF-1.7\n...conteudo...');
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

function feedbackRequest(
  opts: {
    token?: string | null;
    category?: string;
    message?: string;
    file?: { bytes: Uint8Array; filename?: string; type?: string; size?: number } | null;
    headers?: Record<string, string>;
  } = {}
): NextRequest {
  const {
    token = 't',
    category = 'reclamacao',
    message = 'Minha mensagem de feedback',
    file = null,
    headers = {},
  } = opts;
  const form = new FormData();
  form.append('category', category);
  form.append('message', message);
  if (file) {
    const filename = file.filename ?? 'anexo.png';
    const type = file.type ?? 'image/png';
    const blob =
      file.size !== undefined
        ? new File([new Uint8Array(file.size)], filename, { type })
        : new File([file.bytes], filename, { type });
    form.append('anexo', blob);
  }
  const finalHeaders: Record<string, string> = { ...headers };
  if (token) finalHeaders['authorization'] = `Bearer ${token}`;
  return new Request(URL, { method: 'POST', headers: finalHeaders, body: form }) as unknown as NextRequest;
}

beforeEach(() => {
  state.caller = null;
  state.profile = { full_name: 'Maria Aluna', email: 'maria@test.dev' };
  state.profileError = null;
  state.uploadError = null;
  state.insertError = null;
  state.lastUploadPath = null;
  state.lastContentType = null;
  state.lastUploadBody = null;
  state.lastInsert = null;
  state.uploadCalls = 0;
  state.sharpMetadata = { width: 800, height: 600 };
  state.sharpThrows = false;
});

describe('POST /api/feedback', () => {
  it('retorna 401 quando não há usuário logado', async () => {
    state.caller = null;
    const res = await POST(feedbackRequest({ token: null }));
    expect(res.status).toBe(401);
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 403 para requisição cross-site', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(feedbackRequest({ headers: { 'sec-fetch-site': 'cross-site' } }));
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toBe('Origem não permitida');
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 400 para categoria inválida', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(feedbackRequest({ category: 'elogio' }));
    expect(res.status).toBe(400);
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 400 quando a mensagem está vazia', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(feedbackRequest({ message: '   ' }));
    expect(res.status).toBe(400);
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 400 quando a mensagem passa de 4000 caracteres', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(feedbackRequest({ message: 'a'.repeat(4001) }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Mensagem muito longa (máx. 4000 caracteres)');
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 200 sem anexo e insere a linha com o snapshot do remetente', async () => {
    // Professor ainda pendente também pode enviar (requisito é apenas "logado").
    state.caller = { id: 'prof-1', role: 'usuario_comum', account_status: 'pendente' };
    const res = await POST(feedbackRequest({ category: 'sugestao' }));
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
    expect(state.uploadCalls).toBe(0);
    expect(state.lastInsert).toMatchObject({
      user_id: 'prof-1',
      submitter_name: 'Maria Aluna',
      submitter_email: 'maria@test.dev',
      category: 'sugestao',
      message: 'Minha mensagem de feedback',
      attachment_path: null,
      attachment_mime: null,
    });
  });

  it('rejeita SVG com 400 mesmo com Content-Type/nome de imagem e não sobe nada', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(
      feedbackRequest({ file: { bytes: SVG, filename: 'malicioso.png', type: 'image/png' } })
    );
    expect(res.status).toBe(400);
    expect(state.uploadCalls).toBe(0);
    expect(state.lastUploadPath).toBeNull();
    expect(state.lastInsert).toBeNull();
  });

  it('re-encoda imagem raster para WEBP e sobe o buffer reprocessado', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    // Nome/Content-Type enganosos: o servidor usa o formato de saída WEBP.
    const res = await POST(
      feedbackRequest({ file: { bytes: PNG, filename: 'foto.txt', type: 'text/plain' } })
    );
    expect(res.status).toBe(200);
    expect(state.lastUploadPath).toMatch(/\.webp$/);
    expect(state.lastContentType).toBe('image/webp');
    expect(state.lastUploadBody).toBe(REENCODED);
    expect(state.lastInsert).toMatchObject({
      attachment_mime: 'image/webp',
    });
    expect((state.lastInsert as Record<string, unknown>).attachment_path).toMatch(/\.webp$/);
  });

  it('aceita PDF válido (%PDF-) guardando os bytes originais como application/pdf', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(
      feedbackRequest({ file: { bytes: PDF, filename: 'doc.pdf', type: 'application/pdf' } })
    );
    expect(res.status).toBe(200);
    expect(state.lastUploadPath).toMatch(/\.pdf$/);
    expect(state.lastContentType).toBe('application/pdf');
    // Os bytes subidos são os originais do PDF, não um buffer re-encodado.
    const body = state.lastUploadBody as Uint8Array;
    expect(Array.from(body)).toEqual(Array.from(PDF));
    expect(state.lastInsert).toMatchObject({ attachment_mime: 'application/pdf' });
  });

  it('rejeita anexo acima de 10 MB com 400 e não sobe nada', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(
      feedbackRequest({ file: { bytes: PNG, size: 10 * 1024 * 1024 + 1 } })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('O anexo excede o tamanho máximo de 10 MB');
    expect(state.uploadCalls).toBe(0);
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 400 (nunca 500) quando o sharp falha e não sobe nada', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    state.sharpThrows = true;
    const res = await POST(feedbackRequest({ file: { bytes: PNG } }));
    expect(res.status).toBe(400);
    expect(state.uploadCalls).toBe(0);
    expect(state.lastInsert).toBeNull();
  });

  it('retorna 500 genérico quando o upload falha, sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'u1', role: 'usuario_comum' };
    state.uploadError = { message: 'constraint xyz violated' };
    const res = await POST(feedbackRequest({ file: { bytes: PNG } }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao enviar o anexo');
    expect(json.error).not.toContain('constraint');
    expect(state.lastInsert).toBeNull();
    errorSpy.mockRestore();
  });

  it('retorna 500 genérico quando o insert falha, sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'u1', role: 'usuario_comum' };
    state.insertError = { message: 'constraint xyz violated' };
    const res = await POST(feedbackRequest());
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao enviar o feedback');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });

  it('retorna 500 genérico quando a leitura do perfil falha', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'u1', role: 'usuario_comum' };
    state.profileError = { message: 'db down' };
    const res = await POST(feedbackRequest());
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao enviar o feedback');
    expect(json.error).not.toContain('db down');
    errorSpy.mockRestore();
  });
});
