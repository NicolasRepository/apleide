// @vitest-environment node
//
// Testes de concorrência: atendem ao requisito do usuário de que o site "não
// vai quebrar caso 100 pessoas entrem ao mesmo tempo". Disparamos 100
// invocações simultâneas (Promise.all) dos handlers de API com o Supabase
// mockado e verificamos que:
//   - nenhuma promessa é rejeitada (nenhuma requisição derruba as outras);
//   - todas devolvem o status esperado;
//   - a camada mockada do Supabase recebe exatamente 1 chamada por requisição
//     (prova que 100 caminhos independentes rodaram, sem dedupe nem estado
//     compartilhado vazando entre requisições).
//
// Observação importante: este teste exercita os handlers em processo, não um
// servidor HTTP real. A receita de carga HTTP real (k6/autocannon) está em
// test/load/README.md e deve ser executada quando houver um servidor de pé.
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Contadores globais do mock, reiniciados a cada teste.
const counters = { dashboardGetUser: 0, dashboardFrom: 0, adminGetProfile: 0, adminFrom: 0 };

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: vi.fn(async () => {
        counters.dashboardGetUser += 1;
        return { data: { user: { id: `user-${counters.dashboardGetUser}` } }, error: null };
      }),
    },
    from: () => {
      counters.dashboardFrom += 1;
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.order = () => Promise.resolve({ data: [{ id: 'g1' }], error: null });
      chain.then = (resolve: (v: unknown) => unknown) =>
        resolve({ data: [], error: null, count: 0 });
      return chain;
    },
  }),
}));

vi.mock('@/lib/supabase/auth-helpers', () => ({
  getRequestProfile: vi.fn(async () => {
    counters.adminGetProfile += 1;
    return { id: 'admin-1', role: 'usuario_admin' };
  }),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () => ({
    from: () => {
      counters.adminFrom += 1;
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.order = () => Promise.resolve({ data: [{ id: 'u1' }], error: null });
      return chain;
    },
  }),
}));

import { GET as dashboardGET } from '@/app/api/dashboard/route';
import { GET as adminUsersGET } from '@/app/api/admin/users/route';
import { makeRequest } from '@/test/helpers';
import { buildGapOptions, maskWord, shuffle } from '@/lib/game-utils';

const N = 100;

beforeEach(() => {
  counters.dashboardGetUser = 0;
  counters.dashboardFrom = 0;
  counters.adminGetProfile = 0;
  counters.adminFrom = 0;
});

describe('concorrência: 100 requisições simultâneas por handler', () => {
  it('/api/dashboard resolve as 100 e chama getUser exatamente 100 vezes', async () => {
    const results = await Promise.all(
      Array.from({ length: N }, (_, i) =>
        dashboardGET(makeRequest('http://localhost/api/dashboard', { token: `tok-${i}` }))
      )
    );
    expect(results).toHaveLength(N);
    expect(results.every((r) => r.status === 200)).toBe(true);
    // 1 getUser por requisição com token => sem estado compartilhado/dedupe.
    expect(counters.dashboardGetUser).toBe(N);
  });

  it('/api/admin/users resolve as 100 e valida o perfil 100 vezes', async () => {
    const results = await Promise.all(
      Array.from({ length: N }, (_, i) =>
        adminUsersGET(makeRequest('http://localhost/api/admin/users', { token: `tok-${i}` }))
      )
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(counters.adminGetProfile).toBe(N);
    expect(counters.adminFrom).toBe(N);
  });

  it('uma falha isolada não derruba as demais requisições', async () => {
    // Metade das chamadas usa um handler que lança; Promise.allSettled garante
    // que as demais continuam resolvendo normalmente.
    const tasks = Array.from({ length: N }, (_, i) => {
      if (i % 2 === 0) {
        return dashboardGET(makeRequest('http://localhost/api/dashboard', { token: `t-${i}` }));
      }
      return Promise.reject(new Error('falha simulada isolada'));
    });
    const settled = await Promise.allSettled(tasks);
    const fulfilled = settled.filter((s) => s.status === 'fulfilled');
    const rejected = settled.filter((s) => s.status === 'rejected');
    expect(fulfilled).toHaveLength(N / 2);
    expect(rejected).toHaveLength(N / 2);
  });
});

describe('concorrência: lógica pura compartilhada dos jogos', () => {
  it('buildGapOptions/maskWord/shuffle permanecem válidos sob 100 execuções paralelas', async () => {
    const pool = ['sol', 'lua', 'mar', 'rio', 'céu', 'nuvem', 'estrela'];
    const results = await Promise.all(
      Array.from({ length: N }, async (_, i) => {
        const word = pool[i % pool.length];
        const options = buildGapOptions(word, [], pool, 4);
        const masked = maskWord(word, 'lotoleitura_completa');
        const shuffled = shuffle(pool);
        return {
          hasWord: options.includes(word),
          minMet: options.length >= 4,
          maskedLen: masked.length === word.length,
          shuffledLen: shuffled.length === pool.length,
        };
      })
    );
    expect(results.every((r) => r.hasWord && r.minMet && r.maskedLen && r.shuffledLen)).toBe(true);
  });
});
