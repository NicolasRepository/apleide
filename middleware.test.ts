// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware, config } from './middleware';

// Regressão do item de auditoria 03 (defesa em profundidade no edge).
//
// O middleware deve bloquear (fail-closed) /admin e /conteudo quando NÃO há
// cookie de sessão do Supabase (sb-<ref>-auth-token), redirecionando para
// /login; e deixar passar (NextResponse.next) quando o cookie existe.
//
// Antes do middleware existir, estes testes nem compilam/importam; depois,
// passam. As assertivas estão atreladas ao nome de cookie realmente usado.

function makeRequest(path: string, cookie?: string): NextRequest {
  const headers = new Headers();
  if (cookie) headers.set('cookie', cookie);
  return new NextRequest(new URL(`http://localhost${path}`), { headers });
}

const AUTH_COOKIE = 'sb-abcdefghijklmnop-auth-token=some-session-value';

describe('middleware (defesa em profundidade)', () => {
  it('redireciona /admin para /login quando não há cookie de sessão', () => {
    const res = middleware(makeRequest('/admin'));
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('redireciona /conteudo para /login quando não há cookie de sessão', () => {
    const res = middleware(makeRequest('/conteudo'));
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('deixa passar /admin quando o cookie de sessão do Supabase está presente', () => {
    const res = middleware(makeRequest('/admin', AUTH_COOKIE));
    // NextResponse.next() não define redirecionamento.
    expect(res.headers.get('location')).toBeNull();
    expect(res.status).toBe(200);
  });

  it('deixa passar quando o cookie de sessão está fragmentado (sufixo .0)', () => {
    const res = middleware(
      makeRequest('/conteudo', 'sb-abcdefghijklmnop-auth-token.0=parte-da-sessao')
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.status).toBe(200);
  });

  it('ignora cookies que não são de sessão do Supabase (fail-closed)', () => {
    const res = middleware(makeRequest('/admin', 'outro-cookie=valor'));
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('escopa o matcher apenas para /admin e /conteudo', () => {
    expect(config.matcher).toEqual(['/admin/:path*', '/conteudo/:path*']);
  });
});
