import type { ReactElement, ReactNode } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { AuthProvider } from '@/lib/auth-context';

// Helpers compartilhados pelos testes.
//
// renderWithAuth: envolve o componente no AuthProvider real. A maioria dos
// testes de página prefere MOCKAR '@/lib/auth-context' (via vi.mock) para
// controlar o estado de login (user logado/visitante) sem depender do
// Supabase. Este wrapper existe para os casos em que o provider real é
// desejado (ex.: testar o próprio provider).
export function renderWithAuth(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <AuthProvider>{children}</AuthProvider>;
  }
  return render(ui, { wrapper: Wrapper, ...options });
}

// Constrói um Request para testar os handlers de API, com ou sem Bearer token.
export function makeRequest(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Request {
  const { method = 'GET', token, body, headers = {} } = options;
  const finalHeaders: Record<string, string> = { ...headers };
  if (token) finalHeaders['authorization'] = `Bearer ${token}`;
  if (body !== undefined) finalHeaders['content-type'] = 'application/json';

  return new Request(url, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// --- Fábrica de cliente Supabase mockado ---
//
// Builder encadeável que imita a API usada pelas rotas:
//   supabase.from(table).select().eq().maybeSingle()
//   supabase.from(table).insert().select().single()
//   supabase.from(table).select().order()
//   supabase.auth.getUser(token)
//   supabase.auth.admin.deleteUser(id) / updateUserById(id, attrs)
//
// Cada método encadeável devolve o mesmo objeto; o resultado final é resolvido
// via `then` (thenable) com o valor configurado em `result`. Isso permite tanto
// `await query` quanto `await query.maybeSingle()`.
export interface MockSupabaseConfig {
  user?: { id: string } | null;
  // Resultado padrão para leituras (select/order) e escritas quando não há
  // override específico por tabela.
  tableResult?: { data?: unknown; error?: unknown; count?: number };
  // Override por tabela: ex. { games: { data: { id: 'g1' } } }
  byTable?: Record<string, { data?: unknown; error?: unknown; count?: number }>;
  adminDeleteError?: unknown;
  adminUpdateError?: unknown;
}

export function createMockSupabase(config: MockSupabaseConfig = {}) {
  const calls = {
    getUser: 0,
    from: 0,
    insert: 0,
    select: 0,
    deleteUser: 0,
    updateUserById: 0,
  };

  function makeThenable(result: { data?: unknown; error?: unknown; count?: number }) {
    const chain: Record<string, unknown> = {};
    const chainMethods = ['select', 'eq', 'order', 'insert', 'update', 'delete'];
    for (const m of chainMethods) {
      chain[m] = (..._args: unknown[]) => {
        if (m === 'select') calls.select += 1;
        if (m === 'insert') calls.insert += 1;
        return chain;
      };
    }
    chain.maybeSingle = () => Promise.resolve(result);
    chain.single = () => Promise.resolve(result);
    // Torna o próprio chain "await-able" (ex.: await query.order(...)).
    chain.then = (resolve: (v: unknown) => unknown) => resolve(result);
    return chain;
  }

  return {
    __calls: calls,
    auth: {
      getUser: (_token?: string) => {
        calls.getUser += 1;
        return Promise.resolve({ data: { user: config.user ?? null }, error: null });
      },
      admin: {
        deleteUser: (_id: string) => {
          calls.deleteUser += 1;
          return Promise.resolve({ data: {}, error: config.adminDeleteError ?? null });
        },
        updateUserById: (_id: string, _attrs: unknown) => {
          calls.updateUserById += 1;
          return Promise.resolve({ data: {}, error: config.adminUpdateError ?? null });
        },
      },
    },
    from: (table: string) => {
      calls.from += 1;
      const result =
        config.byTable?.[table] ?? config.tableResult ?? { data: [], error: null, count: 0 };
      return makeThenable(result);
    },
  };
}
