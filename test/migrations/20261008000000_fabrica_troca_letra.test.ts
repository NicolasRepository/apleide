// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Como não há banco vivo nos testes, validamos o CONTEÚDO do arquivo de
// migration lido do disco. Segue o padrão de
// test/migrations/20261007000000_restrict_profile_sensitive_columns.test.ts.
// O SQL é GERADO por scripts/gerar-banco-palavras.mjs mas é a fonte versionada
// e autossuficiente aplicada manualmente no Supabase.

const migrationPath = join(
  __dirname,
  '..',
  '..',
  'supabase',
  'migrations',
  '20261008000000_fabrica_troca_letra.sql'
);

function readMigration(): string {
  return readFileSync(migrationPath, 'utf8');
}

const TABLES = [
  'palavras',
  'fabrica_montes',
  'fabrica_monte_palavras',
  'troca_letra_cadeias',
  'troca_letra_vizinhancas',
];

describe('migration 20261008000000_fabrica_troca_letra', () => {
  it('existe e pode ser lida do disco', () => {
    expect(readMigration().length).toBeGreaterThan(0);
  });

  it('documenta aplicação manual no Supabase', () => {
    const sql = readMigration().toLowerCase();
    expect(sql).toContain('aplicar manualmente no supabase');
  });

  it('cria as cinco tabelas de forma idempotente', () => {
    const sql = readMigration();
    for (const t of TABLES) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${t} (`);
    }
  });

  it('habilita RLS em todas as cinco tabelas', () => {
    const sql = readMigration();
    for (const t of TABLES) {
      expect(sql).toContain(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it('tem política de SELECT para anon+authenticated em cada tabela', () => {
    const sql = readMigration();
    for (const t of TABLES) {
      expect(sql).toContain(`DROP POLICY IF EXISTS "select_${t}" ON ${t};`);
      expect(sql).toMatch(
        new RegExp(
          `CREATE POLICY "select_${t}" ON ${t}\\s*\\n\\s*FOR SELECT TO anon, authenticated USING \\(true\\);`
        )
      );
    }
  });

  it('tem política de escrita FOR ALL restrita a papéis autorizados em cada tabela', () => {
    const sql = readMigration();
    for (const t of TABLES) {
      expect(sql).toContain(`DROP POLICY IF EXISTS "write_${t}_authorized" ON ${t};`);
      expect(sql).toContain(`CREATE POLICY "write_${t}_authorized" ON ${t}`);
    }
    // o gate de papel precisa aparecer para a escrita autorizada
    expect(sql).toContain(
      "EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('usuario_autorizado', 'usuario_admin'))"
    );
  });

  it('recria o games_game_type_check incluindo os dois novos tipos', () => {
    const sql = readMigration();
    expect(sql).toContain('ALTER TABLE games DROP CONSTRAINT IF EXISTS games_game_type_check;');
    expect(sql).toContain('ALTER TABLE games ADD CONSTRAINT games_game_type_check');
    // lista completa preservada + novos tipos
    for (const t of [
      'texto_lacunado',
      'texto_fatiado',
      'fatiado_lacunado',
      'lotoleitura_vogais',
      'lotoleitura_consoantes',
      'lotoleitura_completa',
      'forca',
      'memoria_lotoleitura',
      'fabrica_palavras',
      'troca_letra',
    ]) {
      expect(sql).toContain(`'${t}'`);
    }
  });

  it('insere os dois jogos com os slugs corretos e ON CONFLICT (slug) DO NOTHING', () => {
    const sql = readMigration();
    expect(sql).toContain("'fabrica-de-palavras'");
    expect(sql).toContain("'fabrica_palavras'");
    expect(sql).toContain("'troca-letra'");
    expect(sql).toContain("'troca_letra'");
    expect(sql).toContain("(SELECT id FROM subjects WHERE slug = 'portugues')");
    expect(sql).toContain('ON CONFLICT (slug) DO NOTHING;');
    // não deve referenciar a coluna school_year (removida em 20260925)
    expect(sql).not.toContain('school_year');
  });

  it('semeia mais de 500 palavras em palavras', () => {
    const sql = readMigration();
    // conta as tuplas VALUES inseridas em palavras: linhas do tipo ('word', N)
    const matches = sql.match(/^\s*\('[a-z]+', \d+\),?$/gm) ?? [];
    expect(matches.length).toBeGreaterThan(500);
  });

  it('semeia montes, palavras iniciais e arestas de vizinhança', () => {
    const sql = readMigration();
    expect(sql).toContain('INSERT INTO fabrica_montes (letras, rotulo)');
    expect(sql).toContain('INSERT INTO fabrica_monte_palavras (monte_id, word)');
    expect(sql).toContain('INSERT INTO troca_letra_cadeias (palavra_inicial, tamanho_alvo) VALUES');
    expect(sql).toContain('INSERT INTO troca_letra_vizinhancas (palavra, vizinha) VALUES');
  });

  it('cria índices de apoio', () => {
    const sql = readMigration();
    expect(sql).toContain('idx_fabrica_monte_palavras_monte');
    expect(sql).toContain('idx_troca_letra_vizinhancas_palavra');
  });
});
