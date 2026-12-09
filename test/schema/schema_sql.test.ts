// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Regressão: o schema.sql da raiz é a documentação/modelo completo do banco e
// NÃO pode reverter silenciosamente o RBAC/aprovação se for reaplicado. As
// migrations sob supabase/migrations/ são a fonte da verdade; este teste valida
// o CONTEÚDO do schema.sql lido do disco (não há banco vivo nos testes) e falha
// se qualquer uma das correções de segurança for revertida:
//   (a) role CHECK com os três papéis, incluindo 'usuario_admin';
//   (b) select_own_profile liberando leitura para usuario_autorizado E usuario_admin;
//   (c) handle_new_user() inserindo account_status/requested_role com a lógica 'pendente';
//   (d) a tabela profiles declarando as colunas account_status e requested_role;
//   (e) o guard on_profiles_guard_sensitive permanecendo presente.

const schemaPath = join(__dirname, '..', '..', 'schema.sql');

function readSchema(): string {
  return readFileSync(schemaPath, 'utf8');
}

describe('schema.sql (documentação/modelo da raiz)', () => {
  it('existe e pode ser lido do disco', () => {
    const sql = readSchema();
    expect(sql.length).toBeGreaterThan(0);
  });

  it('(a) a CHECK de role inclui os três papéis, incluindo usuario_admin', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(
      /role\s+in\s*\(\s*'usuario_comum',\s*'usuario_autorizado',\s*'usuario_admin'\s*\)/
    );
    expect(sql).toContain("'usuario_admin'");
  });

  it('(b) select_own_profile libera leitura para usuario_autorizado e usuario_admin', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toContain('select_own_profile');
    expect(sql).toMatch(
      /role\s+in\s*\(\s*'usuario_autorizado',\s*'usuario_admin'\s*\)/
    );
  });

  it('(c) handle_new_user insere account_status/requested_role com a lógica pendente', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toContain('handle_new_user');
    // Insere as colunas de aprovação além de role.
    expect(sql).toMatch(
      /insert\s+into\s+public\.profiles\s*\([\s\S]*account_status[\s\S]*requested_role[\s\S]*\)/
    );
    // Lógica pendente: professor solicitado -> 'pendente'.
    expect(sql).toContain('pendente');
    expect(sql).toMatch(
      /raw_user_meta_data->>'requested_role'\s*=\s*'usuario_autorizado'/
    );
    // Não enfraquece a função.
    expect(sql).toContain('security definer');
    // O papel inserido continua sendo usuario_comum (sem acesso elevado).
    expect(sql).toContain("'usuario_comum'");
  });

  it('(d) a tabela profiles declara account_status e requested_role com suas CHECKs', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(
      /account_status\s+text\s+not\s+null\s+default\s+'ativo'/
    );
    expect(sql).toMatch(
      /account_status\s+in\s*\(\s*'ativo',\s*'pendente'\s*\)/
    );
    expect(sql).toContain('requested_role text');
    expect(sql).toMatch(
      /requested_role\s+in\s*\(\s*'usuario_comum',\s*'usuario_autorizado'\s*\)/
    );
  });

  it('(e) o guard de colunas sensíveis permanece presente (não removido)', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toContain('guard_profile_sensitive_columns');
    expect(sql).toContain('on_profiles_guard_sensitive');
    expect(sql).toMatch(/create\s+trigger[\s\S]*before\s+update\s+on\s+profiles/);
  });

  // (f) Caixa de feedback: a tabela feedback precisa estar documentada com suas
  // CHECKs de categoria e status, o limite de tamanho da mensagem, a RLS
  // habilitada e a única política insert_own_feedback. O teste falha se a seção
  // de feedback for revertida ou enfraquecida.
  it('(f) a tabela feedback é declarada com as CHECKs de categoria e status', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(/create\s+table\s+if\s+not\s+exists\s+feedback/);
    expect(sql).toMatch(
      /category\s+text\s+not\s+null\s+check\s*\(\s*category\s+in\s*\(\s*'reclamacao',\s*'sugestao',\s*'bug'\s*\)\s*\)/
    );
    expect(sql).toMatch(/status\s+text\s+not\s+null\s+default\s+'novo'/);
    expect(sql).toMatch(
      /status\s+in\s*\(\s*'novo',\s*'lido',\s*'resolvido'\s*\)/
    );
  });

  it('(f) a mensagem do feedback tem CHECK de char_length <= 4000', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(/check\s*\(\s*char_length\(message\)\s*<=\s*4000\s*\)/);
  });

  it('(f) o título do feedback é NOT NULL com CHECK de char_length <= 150', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(
      /title\s+text\s+not\s+null\s+check\s*\(\s*char_length\(title\)\s*<=\s*150\s*\)/
    );
  });

  it('(f) feedback tem RLS habilitada e apenas a política insert_own_feedback', () => {
    const sql = readSchema().toLowerCase();
    expect(sql).toMatch(/alter\s+table\s+feedback\s+enable\s+row\s+level\s+security/);
    expect(sql).toContain('insert_own_feedback');
    expect(sql).toMatch(
      /create\s+policy\s+"insert_own_feedback"\s+on\s+feedback\s+for\s+insert\s+to\s+authenticated\s+with\s+check\s*\(\s*auth\.uid\(\)\s*=\s*user_id\s*\)/
    );
  });
});
