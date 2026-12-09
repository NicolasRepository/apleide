// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Regressão do item de auditoria 03 (defesa em profundidade no edge).
//
// O middleware agora usa createServerClient do @supabase/ssr e valida a sessão
// via supabase.auth.getUser() (validação criptográfica + refresh), em vez de
// apenas checar a presença do cookie. Deve:
//   - redirecionar (fail-closed) /admin e /conteudo para /login quando getUser
//     NÃO devolve usuário;
//   - deixar passar (NextResponse.next) quando getUser devolve um usuário.
//
// Mockamos @supabase/ssr para controlar o retorno de getUser por teste. O teste
// FALHA se a migração for revertida (volta a checar presença de cookie), pois
// aqui não há cookie algum e o pass-through depende de getUser -> usuário.
const state: {
  user: { id: string } | null;
  accountStatus: 'ativo' | 'pendente' | null;
} = { user: null, accountStatus: 'ativo' };

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn(async () => ({ data: { user: state.user }, error: null })),
    },
    // Cadeia from(...).select(...).eq(...).maybeSingle() usada pelo gate de
    // conta pendente. Devolve account_status configurável por teste. Usa a
    // MESMA (anon) key do client de cookie; nunca a service_role no edge.
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(async () => ({
            data: state.accountStatus ? { account_status: state.accountStatus } : null,
            error: null,
          })),
        })),
      })),
    })),
  })),
}));

import { middleware, config } from './middleware';

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(`http://localhost${path}`));
}

beforeEach(() => {
  state.user = null;
  state.accountStatus = 'ativo';
});

describe('middleware (defesa em profundidade)', () => {
  it('redireciona /admin para /login quando getUser não devolve usuário', async () => {
    state.user = null;
    const res = await middleware(makeRequest('/admin'));
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('redireciona /conteudo para /login quando getUser não devolve usuário', async () => {
    state.user = null;
    const res = await middleware(makeRequest('/conteudo'));
    expect([307, 308]).toContain(res.status);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('deixa passar /admin quando getUser devolve um usuário válido e ativo', async () => {
    state.user = { id: 'user-1' };
    state.accountStatus = 'ativo';
    const res = await middleware(makeRequest('/admin'));
    // NextResponse.next() não define redirecionamento.
    expect(res.headers.get('location')).toBeNull();
    expect(res.status).toBe(200);
  });

  it('deixa passar /conteudo quando getUser devolve um usuário válido e ativo', async () => {
    state.user = { id: 'user-1' };
    state.accountStatus = 'ativo';
    const res = await middleware(makeRequest('/conteudo'));
    expect(res.headers.get('location')).toBeNull();
    expect(res.status).toBe(200);
  });

  it('redireciona /conteudo para /dashboard quando a conta está pendente', async () => {
    state.user = { id: 'user-1' };
    state.accountStatus = 'pendente';
    const res = await middleware(makeRequest('/conteudo'));
    expect([307, 308]).toContain(res.status);
    const location = res.headers.get('location');
    expect(location).toContain('/dashboard');
    expect(location).toContain('pendente=1');
  });

  it('redireciona /admin para /dashboard quando a conta está pendente', async () => {
    state.user = { id: 'user-1' };
    state.accountStatus = 'pendente';
    const res = await middleware(makeRequest('/admin'));
    expect([307, 308]).toContain(res.status);
    const location = res.headers.get('location');
    expect(location).toContain('/dashboard');
    expect(location).toContain('pendente=1');
  });

  it('escopa o matcher apenas para /admin e /conteudo', () => {
    expect(config.matcher).toEqual(['/admin/:path*', '/conteudo/:path*']);
  });
});
