// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Regressão do item de auditoria 03: getRequestProfile passa a resolver o
// usuário de DUAS fontes.
//   - Bearer: valida o token via anon.auth.getUser(token) (@supabase/supabase-js).
//   - Cookie: sem Bearer, valida a sessão via createSupabaseServerClient
//     (@supabase/ssr) e seu auth.getUser().
// Em ambos os casos o perfil é carregado pelo cliente admin (service_role).
//
// Estes testes garantem que o caminho de cookie funciona (clientes migrados) E
// que o caminho Bearer continua funcionando (clientes legados), sem regressão.
const state: {
  bearerUser: { id: string } | null;
  cookieUser: { id: string } | null;
  profile: unknown;
} = { bearerUser: null, cookieUser: null, profile: null };

// Cliente anon do @supabase/supabase-js: usado no caminho Bearer. getUser
// recebe o token e devolve o usuário configurado.
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: vi.fn(async (_token?: string) => ({
        data: { user: state.bearerUser },
        error: null,
      })),
    },
  }),
}));

// Cliente de cookie (@supabase/ssr) exposto por lib/supabase/server: usado no
// caminho sem Bearer. getUser() (sem argumento) lê a sessão do cookie.
vi.mock('./server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({ data: { user: state.cookieUser }, error: null })),
    },
  })),
}));

// Cliente admin (service_role): carrega o perfil. Nunca usado para autenticar.
vi.mock('./admin', () => ({
  createSupabaseAdminClient: () => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: state.profile, error: null });
      return chain;
    },
  }),
}));

import { getRequestProfile } from './auth-helpers';

function requestWith(token?: string): Request {
  const headers = new Headers();
  if (token) headers.set('authorization', `Bearer ${token}`);
  return new Request('http://localhost/api/qualquer', { headers });
}

beforeEach(() => {
  state.bearerUser = null;
  state.cookieUser = null;
  state.profile = null;
});

describe('getRequestProfile (Bearer + cookie)', () => {
  it('resolve o perfil pelo Bearer token (caminho legado)', async () => {
    state.bearerUser = { id: 'user-bearer' };
    state.profile = { id: 'user-bearer', role: 'usuario_admin' };

    const profile = await getRequestProfile(requestWith('token-valido'));

    expect(profile).toEqual({ id: 'user-bearer', role: 'usuario_admin' });
  });

  it('resolve o perfil pela sessão em cookie quando não há Bearer', async () => {
    state.cookieUser = { id: 'user-cookie' };
    state.profile = { id: 'user-cookie', role: 'usuario_autorizado' };

    const profile = await getRequestProfile(requestWith());

    expect(profile).toEqual({ id: 'user-cookie', role: 'usuario_autorizado' });
  });

  it('devolve account_status junto de id e role quando presente no perfil', async () => {
    state.cookieUser = { id: 'user-cookie' };
    state.profile = { id: 'user-cookie', role: 'usuario_comum', account_status: 'pendente' };

    const profile = await getRequestProfile(requestWith());

    expect(profile).toEqual({
      id: 'user-cookie',
      role: 'usuario_comum',
      account_status: 'pendente',
    });
  });

  it('retorna null quando não há Bearer nem sessão em cookie', async () => {
    state.bearerUser = null;
    state.cookieUser = null;

    const profile = await getRequestProfile(requestWith());

    expect(profile).toBeNull();
  });

  it('retorna null quando o Bearer token é inválido (getUser sem usuário)', async () => {
    state.bearerUser = null;

    const profile = await getRequestProfile(requestWith('token-invalido'));

    expect(profile).toBeNull();
  });
});
