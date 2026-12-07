// Setup global dos testes (Vitest).
//
// IMPORTANTE: as variáveis de ambiente do Supabase precisam existir ANTES de
// qualquer import de módulo que as leia no topo (ex.: lib/supabase/client.ts
// chama createClient(url, anonKey) no carregamento). Por isso elas são
// definidas aqui, no setupFile, que o Vitest executa antes dos arquivos de
// teste. São valores de mentira: nenhum teste acessa o Supabase real; o
// cliente é sempre mockado com vi.mock.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'http://localhost:54321';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'anon-key-de-teste';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'service-role-key-de-teste';

import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Desmonta a árvore React e limpa mocks entre os testes para evitar
// vazamento de estado de um teste para o outro.
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Polyfills do jsdom que algumas telas/componentes (shadcn/Radix, áudio de
// feedback dos jogos) esperam encontrar no navegador e que o jsdom não traz.
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;
  }

  if (!window.scrollTo) {
    // jsdom não implementa scrollTo; componentes que rolam a página chamam isso.
    window.scrollTo = () => {};
  }

  if (!('ResizeObserver' in window)) {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver =
      ResizeObserverMock;
  }

  if (!('IntersectionObserver' in window)) {
    class IntersectionObserverMock {
      root = null;
      rootMargin = '';
      thresholds = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
      IntersectionObserverMock;
  }

  // HTMLMediaElement.play/pause não são implementados pelo jsdom; o áudio de
  // feedback dos jogos (lib/audio.ts) os invoca.
  if (typeof window.HTMLMediaElement !== 'undefined') {
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
    window.HTMLMediaElement.prototype.pause = vi.fn();
  }
}
