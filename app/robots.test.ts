// @vitest-environment node
import { describe, it, expect } from 'vitest';
import robots from '@/app/robots';

describe('robots', () => {
  it('permite a raiz e bloqueia áreas privadas', () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules[0] : result.rules;
    const disallow = Array.isArray(rules?.disallow) ? rules.disallow : [rules?.disallow];

    expect(rules?.allow).toBe('/');
    expect(disallow).toContain('/api/');
    expect(disallow).toContain('/admin/');
    expect(disallow).toContain('/perfil');
  });

  it('aponta para o sitemap na origem configurada', () => {
    const result = robots();

    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
