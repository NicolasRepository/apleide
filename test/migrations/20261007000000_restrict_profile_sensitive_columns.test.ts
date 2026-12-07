// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Regressão do item P0 (auditoria 08 & 14): a migration deve criar um guard que
// impede um usuário 'authenticated' de alterar role/account_status/requested_role
// na própria linha de profiles, mantendo o caminho service_role funcionando.
// Como não há banco vivo nos testes, validamos o CONTEÚDO do arquivo de migration
// lido do disco. O teste falha se o arquivo não existir ou se qualquer parte do
// guard (trigger BEFORE UPDATE, as três colunas, o RAISE, o gate de papel) for
// removida.

const migrationPath = join(
  __dirname,
  '..',
  '..',
  'supabase',
  'migrations',
  '20261007000000_restrict_profile_sensitive_columns.sql'
);

function readMigration(): string {
  return readFileSync(migrationPath, 'utf8');
}

describe('migration 20261007000000_restrict_profile_sensitive_columns', () => {
  it('existe e pode ser lida do disco', () => {
    const sql = readMigration();
    expect(sql.length).toBeGreaterThan(0);
  });

  it('cria um trigger BEFORE UPDATE em profiles', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toContain('before update');
    expect(sql).toContain('on profiles');
    // Trigger precisa disparar por linha para comparar OLD/NEW.
    expect(sql).toContain('for each row');
    // CREATE TRIGGER ... BEFORE UPDATE ON profiles
    expect(sql).toMatch(/create\s+trigger[\s\S]*before\s+update\s+on\s+profiles/);
  });

  it('referencia as três colunas sensíveis', () => {
    const sql = readMigration();
    expect(sql).toContain('role');
    expect(sql).toContain('account_status');
    expect(sql).toContain('requested_role');
  });

  it('compara OLD vs NEW das três colunas sensíveis', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toMatch(/new\.role\s+is\s+distinct\s+from\s+old\.role/);
    expect(sql).toMatch(
      /new\.account_status\s+is\s+distinct\s+from\s+old\.account_status/
    );
    expect(sql).toMatch(
      /new\.requested_role\s+is\s+distinct\s+from\s+old\.requested_role/
    );
  });

  it('levanta exceção quando a alteração é proibida', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toContain('raise exception');
  });

  it('bloqueia apenas o papel authenticated (service_role passa)', () => {
    const sql = readMigration().toLowerCase();
    // Gate explícito no papel authenticated; service_role roda sob outro papel.
    expect(sql).toMatch(/auth\.role\(\)\s*=\s*'authenticated'/);
  });

  it('usa SECURITY DEFINER com search_path fixado', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toContain('security definer');
    expect(sql).toMatch(/set\s+search_path\s*=\s*public,\s*pg_temp/);
  });

  it('é idempotente (CREATE OR REPLACE / DROP TRIGGER IF EXISTS)', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toContain('create or replace function');
    expect(sql).toContain('drop trigger if exists');
  });
});
