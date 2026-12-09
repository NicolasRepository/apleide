// @vitest-environment node
import { describe, it, expect } from 'vitest';
import manifest from '@/app/manifest';

describe('manifest', () => {
  it('expõe os dados de identidade do Apleide', () => {
    const result = manifest();

    expect(result.name).toBe('Apleide');
    expect(result.short_name).toBe('Apleide');
    expect(result.start_url).toBe('/');
    expect(result.display).toBe('standalone');
    expect(result.theme_color).toBe('#FF6600');
  });

  it('referencia os ícones do App Router', () => {
    const icons = manifest().icons ?? [];
    const sources = icons.map((icon) => icon.src);

    expect(sources).toContain('/icon.png');
    expect(sources).toContain('/apple-icon.png');
  });
});
