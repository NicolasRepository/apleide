// @vitest-environment node
import { describe, it, expect } from 'vitest';
import sitemap from '@/app/sitemap';

describe('sitemap', () => {
  it('lista as rotas públicas estáticas', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls.some((url) => url.endsWith('/'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/sobre'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/cadastro'))).toBe(true);
  });

  it('não inclui rotas administrativas, de API ou autenticadas', () => {
    const urls = sitemap().map((entry) => entry.url);

    expect(urls.some((url) => url.includes('/admin'))).toBe(false);
    expect(urls.some((url) => url.includes('/api'))).toBe(false);
    expect(urls.some((url) => url.includes('/perfil'))).toBe(false);
  });

  it('cada entrada tem url absoluta e data de modificação', () => {
    for (const entry of sitemap()) {
      expect(entry.url).toMatch(/^https?:\/\//);
      expect(entry.lastModified).toBeInstanceOf(Date);
    }
  });
});
