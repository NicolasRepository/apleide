'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * Pré-carrega uma lista de URLs de imagem e só sinaliza `ready` quando todas
 * estiverem decodificadas (prontas para pintar sem "pop-in").
 *
 * Detalhes de implementação:
 * - Executa apenas no cliente (guarda de SSR); durante o SSR `ready` fica false.
 * - Usa `new Image()` + `img.decode()` quando disponível, com fallback para
 *   onload/onerror, envolvendo cada URL numa Promise que sempre resolve
 *   (settled) em vez de lançar erro.
 * - Usa `Promise.allSettled` para que uma única URL quebrada/ausente nunca
 *   trave o carregamento para sempre.
 * - Tem um timeout de segurança (8000ms) que força `ready=true` mesmo que
 *   alguma imagem nunca resolva.
 * - Lista vazia (ou só com URLs vazias) => `ready=true` imediatamente.
 * - Usa uma flag de cancelamento na limpeza do efeito para evitar setState
 *   após o unmount.
 * - A dependência do efeito é uma chave estável derivada das URLs, então
 *   re-renderizações com o mesmo conjunto de URLs não reexecutam o pré-carregamento.
 */

const SAFETY_TIMEOUT_MS = 8000;

export function useImagePreload(urls: string[]): { ready: boolean } {
  // Lista de URLs únicas e não vazias, ordenada para gerar uma chave estável
  // independente da ordem de entrada.
  const uniqueUrls = useMemo(() => {
    const cleaned = urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
    return Array.from(new Set(cleaned)).sort();
  }, [urls]);

  // Chave estável: só muda quando o conjunto de URLs realmente muda.
  const key = useMemo(() => uniqueUrls.join('|'), [uniqueUrls]);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Guarda de SSR: não há window/Image fora do navegador.
    if (typeof window === 'undefined') return;

    // Lista vazia => pronto imediatamente, sem trabalho.
    if (uniqueUrls.length === 0) {
      setReady(true);
      return;
    }

    let cancelled = false;
    setReady(false);

    const preloadOne = (url: string): Promise<void> =>
      new Promise<void>((resolve) => {
        const img = new Image();

        const done = () => resolve();

        img.onload = () => {
          // Prefere decode() para garantir que a imagem está pronta para pintar.
          if (typeof img.decode === 'function') {
            img.decode().then(done, done);
          } else {
            done();
          }
        };
        img.onerror = () => done();

        img.src = url;

        // Caso a imagem já esteja em cache e `complete` seja true, tenta
        // decodificar imediatamente (onload pode não disparar para imagens
        // já carregadas em alguns navegadores).
        if (img.complete && img.naturalWidth > 0) {
          if (typeof img.decode === 'function') {
            img.decode().then(done, done);
          } else {
            done();
          }
        }
      });

    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setReady(true);
    }, SAFETY_TIMEOUT_MS);

    Promise.allSettled(uniqueUrls.map(preloadOne)).then(() => {
      if (cancelled) return;
      window.clearTimeout(timeoutId);
      setReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
    // `key` representa de forma estável o conjunto de URLs; `uniqueUrls` muda
    // junto com `key`, então o efeito não reexecuta em re-renderizações com as
    // mesmas URLs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { ready };
}
