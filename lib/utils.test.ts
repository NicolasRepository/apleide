import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn', () => {
  it('junta classes e ignora valores falsy', () => {
    expect(cn('a', false && 'b', undefined, 'c')).toBe('a c');
  });

  it('resolve conflitos de tailwind mantendo a última', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('aceita objetos condicionais (clsx)', () => {
    expect(cn({ active: true, hidden: false })).toBe('active');
  });
});
