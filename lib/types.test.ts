import { describe, it, expect } from 'vitest';
import { isAuthorized, isAdmin, isPending } from '@/lib/types';

describe('isAuthorized', () => {
  it('é verdadeiro para autorizado e admin', () => {
    expect(isAuthorized('usuario_autorizado')).toBe(true);
    expect(isAuthorized('usuario_admin')).toBe(true);
  });

  it('é falso para comum, nulo ou indefinido', () => {
    expect(isAuthorized('usuario_comum')).toBe(false);
    expect(isAuthorized(null)).toBe(false);
    expect(isAuthorized(undefined)).toBe(false);
  });
});

describe('isAdmin', () => {
  it('só é verdadeiro para admin', () => {
    expect(isAdmin('usuario_admin')).toBe(true);
    expect(isAdmin('usuario_autorizado')).toBe(false);
    expect(isAdmin('usuario_comum')).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
});

describe('isPending', () => {
  it('é verdadeiro apenas quando account_status é "pendente"', () => {
    expect(isPending({ account_status: 'pendente' })).toBe(true);
    expect(isPending({ account_status: 'ativo' })).toBe(false);
    expect(isPending({})).toBe(false);
    expect(isPending(null)).toBe(false);
    expect(isPending(undefined)).toBe(false);
  });
});
