import { describe, it, expect } from 'vitest';
import { normalize } from '@/lib/game-utils';

// Teste de fumaça: prova que o Vitest roda e que o alias '@/...' resolve.
describe('harness de testes', () => {
  it('executa e resolve o alias @/', () => {
    expect(normalize('  AB ')).toBe('ab');
  });
});
