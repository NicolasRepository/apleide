// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Estado controlado por teste: quem é o chamador (role) e eventuais erros
// do storage/insert. A rota autoriza via getRequestProfile e grava via o
// cliente admin (service_role), ambos mockados aqui.
const state: {
  caller: { id: string; role: string; account_status?: string } | null;
  uploadError: unknown;
  insertError: unknown;
  lastUploadPath: string | null;
  lastContentType: string | null;
  lastUploadBody: unknown;
} = {
  caller: null,
  uploadError: null,
  insertError: null,
  lastUploadPath: null,
  lastContentType: null,
  lastUploadBody: null,
};

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => state.caller),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    storage: {
      from: () => ({
        upload: (path: string, bytes: unknown, opts?: { contentType?: string }) => {
          state.lastUploadPath = path;
          state.lastContentType = opts?.contentType ?? null;
          state.lastUploadBody = bytes;
          return Promise.resolve({ error: state.uploadError });
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cdn.test/lotoleitura-images/${path}` },
        }),
      }),
    },
    from: () => ({
      insert: () => Promise.resolve({ error: state.insertError }),
    }),
  })),
}));

import { POST } from './route';

const URL = 'http://localhost/api/conteudo/lotoleitura-upload';

// Assinaturas de bytes para os cenários.
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

function uploadRequest(
  fileBytes: Uint8Array,
  opts: { token?: string | null; word?: string; filename?: string; type?: string } = {}
): Request {
  const { token = 't', word = 'banana', filename = 'foto.png', type = 'image/png' } = opts;
  const form = new FormData();
  form.append('word', word);
  form.append('literacy_level_id', '');
  form.append('image', new File([fileBytes], filename, { type }));
  const headers: Record<string, string> = {};
  if (token) headers['authorization'] = `Bearer ${token}`;
  return new Request(URL, { method: 'POST', headers, body: form });
}

beforeEach(() => {
  state.caller = null;
  state.uploadError = null;
  state.insertError = null;
  state.lastUploadPath = null;
  state.lastContentType = null;
  state.lastUploadBody = null;
});

describe('POST /api/conteudo/lotoleitura-upload', () => {
  it('retorna 403 quando o chamador não é usuario_autorizado/admin', async () => {
    state.caller = { id: 'u1', role: 'usuario_comum' };
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(403);
  });

  it('retorna 403 quando não há perfil (sem token válido)', async () => {
    state.caller = null;
    const res = await POST(uploadRequest(PNG, { token: null }));
    expect(res.status).toBe(403);
  });

  it('retorna 403 para chamador pendente mesmo com role autorizada', async () => {
    // Defesa em profundidade: account_status 'pendente' bloqueia o upload
    // mesmo que a role, isoladamente, passasse em isAuthorized.
    state.caller = { id: 'a1', role: 'usuario_autorizado', account_status: 'pendente' };
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(403);
    expect(state.lastUploadPath).toBeNull();
  });

  it('retorna 400 para payload SVG mesmo com Content-Type/nome de imagem', async () => {
    state.caller = { id: 'a1', role: 'usuario_autorizado' };
    // Declara image/png e nome .png, mas os bytes são SVG: deve ser rejeitado.
    const res = await POST(uploadRequest(SVG, { filename: 'malicioso.png', type: 'image/png' }));
    expect(res.status).toBe(400);
    expect(state.lastUploadPath).toBeNull();
  });

  it('retorna 400 para bytes que não batem com nenhuma assinatura raster', async () => {
    state.caller = { id: 'a1', role: 'usuario_autorizado' };
    const junk = new TextEncoder().encode('isto nao e uma imagem');
    const res = await POST(uploadRequest(junk));
    expect(res.status).toBe(400);
    expect(state.lastUploadPath).toBeNull();
  });

  it('retorna 400 quando a imagem excede 5 MB', async () => {
    state.caller = { id: 'a1', role: 'usuario_autorizado' };
    // PNG válido no cabeçalho, mas acima do limite de tamanho.
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set(PNG.subarray(0, 8), 0);
    const res = await POST(uploadRequest(big));
    expect(res.status).toBe(400);
    expect(state.lastUploadPath).toBeNull();
  });

  it('retorna 400 quando o arquivo está vazio', async () => {
    state.caller = { id: 'a1', role: 'usuario_autorizado' };
    const res = await POST(uploadRequest(new Uint8Array(0)));
    expect(res.status).toBe(400);
  });

  it('retorna 200 para imagem válida: sobe os bytes originais com mime/extensão detectados', async () => {
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    // Nome/Content-Type enganosos: o servidor ignora e usa o tipo detectado.
    const res = await POST(uploadRequest(PNG, { filename: 'qualquer.txt', type: 'text/plain' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    // O path e o contentType refletem o magic byte detectado (PNG).
    expect(state.lastUploadPath).toMatch(/\.png$/);
    expect(state.lastContentType).toBe('image/png');
    // O que subiu são os BYTES ORIGINAIS, não um buffer re-encodado.
    const body = state.lastUploadBody as Uint8Array;
    expect(Array.from(body)).toEqual(Array.from(PNG));
    expect(json.image_url).toContain(state.lastUploadPath);
  });

  it('retorna 500 genérico quando o upload falha, sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.uploadError = { message: 'constraint xyz violated' };
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao enviar a imagem');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });

  it('retorna 500 genérico quando o insert falha, sem vazar o erro do provedor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.caller = { id: 'admin-1', role: 'usuario_admin' };
    state.insertError = { message: 'constraint xyz violated' };
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe('Erro ao cadastrar a palavra');
    expect(json.error).not.toContain('constraint');
    errorSpy.mockRestore();
  });
});
