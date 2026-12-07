import { describe, it, expect } from 'vitest';
import { BookOpen, Calculator } from 'lucide-react';
import { resolveIcon } from '@/lib/icon-map';

describe('resolveIcon', () => {
  it('devolve o ícone correspondente ao nome conhecido', () => {
    expect(resolveIcon('Calculator')).toBe(Calculator);
    expect(resolveIcon('BookOpen')).toBe(BookOpen);
  });

  it('usa BookOpen como fallback para nome desconhecido, nulo ou indefinido', () => {
    expect(resolveIcon('Inexistente')).toBe(BookOpen);
    expect(resolveIcon(null)).toBe(BookOpen);
    expect(resolveIcon(undefined)).toBe(BookOpen);
  });
});
