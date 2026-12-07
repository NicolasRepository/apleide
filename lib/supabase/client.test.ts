import { describe, it, expect, vi } from 'vitest';

// Regressão do item de auditoria 03 (sessão fora de storage acessível por JS).
//
// O cliente do navegador passou a ser construído com createBrowserClient do
// @supabase/ssr, que guarda a sessão em COOKIES em vez de localStorage,
// removendo o token de acesso de longa duração do storage acessível por
// JavaScript (causa-raiz de exfiltração por XSS).
//
// Mockamos @supabase/ssr para capturar como o cliente é construído e garantir
// que as opções relevantes ao fluxo de recuperação de senha (flowType pkce +
// detectSessionInUrl) sejam preservadas. Este teste FALHA se a migração for
// revertida para createClient do @supabase/supabase-js.
type BrowserClientOptions = {
  auth?: {
    flowType?: string;
    autoRefreshToken?: boolean;
    detectSessionInUrl?: boolean;
  };
};

const createBrowserClient = vi.fn(
  (_url?: string, _key?: string, _options?: BrowserClientOptions) => ({ auth: {} }),
);

vi.mock('@supabase/ssr', () => ({
  createBrowserClient: (url: string, key: string, options?: BrowserClientOptions) =>
    createBrowserClient(url, key, options),
}));

describe('lib/supabase/client', () => {
  it('cria o cliente do navegador via createBrowserClient (@supabase/ssr) com pkce', async () => {
    // Import dinâmico para que o mock acima já esteja ativo no carregamento do
    // módulo (que chama createBrowserClient no topo).
    await import('./client');

    expect(createBrowserClient).toHaveBeenCalledTimes(1);

    const [url, anonKey, options] = createBrowserClient.mock.calls[0];

    expect(typeof url).toBe('string');
    expect(typeof anonKey).toBe('string');
    // Preservados para o fluxo de /redefinir-senha (PASSWORD_RECOVERY).
    expect(options?.auth?.flowType).toBe('pkce');
    expect(options?.auth?.detectSessionInUrl).toBe(true);
    expect(options?.auth?.autoRefreshToken).toBe(true);
  });
});
