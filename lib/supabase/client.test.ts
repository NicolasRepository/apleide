import { describe, it, expect, vi } from 'vitest';

// Regressão do item de auditoria 03 (sessão em storage do navegador).
//
// Mockamos createClient do @supabase/supabase-js para capturar as opções com
// que o cliente do navegador é construído. O objetivo é garantir que o fluxo
// seja 'pkce' (o token NÃO fica mais no hash da URL) e que a sessão continue
// persistida, preservando o fluxo de recuperação de senha.
//
// Este teste FALHA enquanto flowType for 'implicit' e PASSA com 'pkce'.
type ClientOptions = {
  auth?: {
    flowType?: string;
    persistSession?: boolean;
    autoRefreshToken?: boolean;
    detectSessionInUrl?: boolean;
  };
};

const createClient = vi.fn(
  (_url?: string, _key?: string, _options?: ClientOptions) => ({ auth: {} }),
);

vi.mock('@supabase/supabase-js', () => ({
  createClient: (url: string, key: string, options?: ClientOptions) =>
    createClient(url, key, options),
}));

describe('lib/supabase/client', () => {
  it('cria o cliente do navegador com flowType pkce e sessão persistida', async () => {
    // Import dinâmico para que o mock acima já esteja ativo no carregamento
    // do módulo (que chama createClient no topo).
    await import('./client');

    expect(createClient).toHaveBeenCalledTimes(1);
    const options = createClient.mock.calls[0][2];

    expect(options?.auth?.flowType).toBe('pkce');
    expect(options?.auth?.persistSession).toBe(true);
    // Preservados para o fluxo de /redefinir-senha (PASSWORD_RECOVERY).
    expect(options?.auth?.autoRefreshToken).toBe(true);
    expect(options?.auth?.detectSessionInUrl).toBe(true);
  });
});
