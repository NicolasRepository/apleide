// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';
import { makeRequest } from '@/test/helpers';

const URL = 'http://localhost/api/cadastro/notificar-professor';
const ADMIN_EMAIL = 'nicolasalmeidafaria@gmail.com';

const originalFetch = global.fetch;

beforeEach(() => {
  delete process.env.BREVO_API_KEY;
  delete process.env.BREVO_SENDER_EMAIL;
  vi.restoreAllMocks();
});

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.BREVO_API_KEY;
  delete process.env.BREVO_SENDER_EMAIL;
});

describe('POST /api/cadastro/notificar-professor', () => {
  it('retorna 400 quando o e-mail está ausente ou vazio', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await POST(makeRequest(URL, { method: 'POST', body: { email: '', fullName: 'Fulano' } }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const res2 = await POST(makeRequest(URL, { method: 'POST', body: { fullName: 'Fulano' } }));
    expect(res2.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('degrada graciosamente quando BREVO_API_KEY não está configurada', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const res = await POST(
      makeRequest(URL, { method: 'POST', body: { email: 'prof@exemplo.com', fullName: 'Prof Teste' } })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: false, reason: 'email_not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('envia via Brevo e retorna { sent: true } quando a chave está configurada', async () => {
    process.env.BREVO_API_KEY = 'chave-de-teste';
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }) as Response);
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await POST(
      makeRequest(URL, { method: 'POST', body: { email: 'prof@exemplo.com', fullName: 'Prof Teste' } })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    const headers = init.headers as Record<string, string>;
    expect(headers['api-key']).toBe('chave-de-teste');
    const payload = JSON.parse(init.body as string);
    expect(payload.to).toEqual([{ email: ADMIN_EMAIL }]);
  });

  it('retorna 502 quando o provedor responde com erro', async () => {
    process.env.BREVO_API_KEY = 'chave-de-teste';
    const fetchMock = vi.fn(async () => ({ ok: false, status: 500 }) as Response);
    global.fetch = fetchMock as unknown as typeof fetch;
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await POST(
      makeRequest(URL, { method: 'POST', body: { email: 'prof@exemplo.com', fullName: 'Prof Teste' } })
    );

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ sent: false, reason: 'provider_error' });
  });
});
