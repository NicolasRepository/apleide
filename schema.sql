-- ============================================================
-- Apleide — Schema do Banco de Dados (Neon / PostgreSQL)
-- ============================================================
-- Este arquivo documenta a modelagem completa do banco de dados.
-- As tabelas são criadas via Supabase (que usa PostgreSQL por baixo).
-- Compatível com Neon PostgreSQL.
-- ============================================================

-- 1. PROFILES (extensão de auth.users do Supabase)
--    Armazena dados extras do usuário, incluindo o sistema de roles.
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT,
  role        TEXT NOT NULL DEFAULT 'usuario_comum'
              CHECK (role IN ('usuario_comum', 'usuario_autorizado', 'usuario_admin')),
  -- account_status: estado de aprovação da conta. 'pendente' é usado quando um
  -- cadastro solicita o papel de professor e aguarda a liberação de um admin.
  -- O estado de pendência NÃO é um papel; a conta pendente mantém role
  -- 'usuario_comum' (sem acesso elevado) até a aprovação.
  account_status TEXT NOT NULL DEFAULT 'ativo'
              CHECK (account_status IN ('ativo', 'pendente')),
  -- requested_role: papel solicitado no cadastro (NULL = nenhum). Apenas
  -- 'usuario_comum' (aluno) ou 'usuario_autorizado' (professor) são solicitáveis;
  -- 'usuario_admin' nunca é solicitável pelo cadastro.
  requested_role TEXT
              CHECK (requested_role IN ('usuario_comum', 'usuario_autorizado')),
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 2. SUBJECTS (Disciplinas)
--    Disciplinas disponíveis na plataforma (Português, Matemática, etc.)
CREATE TABLE IF NOT EXISTS subjects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  icon        TEXT,
  color       TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

-- 3. GAMES (Jogos disponíveis)
--    Catálogo de jogos educacionais.
CREATE TABLE IF NOT EXISTS games (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  description TEXT,
  subject_id  UUID REFERENCES subjects(id) ON DELETE SET NULL,
  school_year TEXT NOT NULL,
  difficulty  TEXT DEFAULT 'facil'
              CHECK (difficulty IN ('facil', 'medio', 'dificil')),
  thumbnail   TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE games ENABLE ROW LEVEL SECURITY;

-- 4. USER_PROGRESS (Pontuações / Progresso)
--    Registra o progresso e pontuação de cada usuário em cada jogo.
CREATE TABLE IF NOT EXISTS user_progress (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL DEFAULT auth.uid()
              REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id     UUID REFERENCES games(id) ON DELETE CASCADE,
  score       INTEGER DEFAULT 0,
  completed   BOOLEAN DEFAULT false,
  played_at   TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- 5. FEEDBACK (Caixa de feedback: reclamações / sugestões / bug)
--    Recebe os envios da caixa de feedback do site. Qualquer usuário logado e
--    com e-mail confirmado (aluno ou professor, aprovado ou não) pode enviar.
--    O fluxo é "enviar e pronto": o usuário NÃO tem tela de histórico; somente o
--    admin lê tudo pela área administrativa (caminho service_role). Guardamos um
--    snapshot de nome/e-mail de quem enviou para a listagem admin ser
--    autossuficiente. Cada envio tem um título obrigatório (resumo curto de até
--    150 caracteres) além da mensagem. O anexo opcional (1 arquivo, PDF ou
--    imagem) fica fora do banco, no bucket PRIVADO `feedback-anexos` (criado
--    manualmente no Supabase Storage); aqui guardamos apenas o caminho e o mime
--    real validado no servidor.
CREATE TABLE IF NOT EXISTS feedback (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  submitter_name   TEXT,
  submitter_email  TEXT NOT NULL,
  category         TEXT NOT NULL CHECK (category IN ('reclamacao', 'sugestao', 'bug')),
  title            TEXT NOT NULL CHECK (char_length(title) <= 150),
  message          TEXT NOT NULL CHECK (char_length(message) <= 4000),
  attachment_path  TEXT,
  attachment_mime  TEXT,
  status           TEXT NOT NULL DEFAULT 'novo'
                   CHECK (status IN ('novo', 'lido', 'resolvido')),
  created_at       TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- POLÍTICAS DE SEGURANÇA (RLS - Row Level Security)
-- ============================================================

-- PROFILES: cada usuário vê e edita apenas seu próprio perfil.
-- Usuários autorizados (usuario_autorizado) e administradores (usuario_admin)
-- podem ver todos os perfis.
DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles
  FOR SELECT TO authenticated USING (auth.uid() = id OR role IN ('usuario_autorizado', 'usuario_admin'));

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Guarda de colunas sensíveis: role, account_status e requested_role só podem
-- ser escritas via service_role (rotas admin). A política update_own_profile
-- acima não restringe colunas, então um trigger BEFORE UPDATE rejeita qualquer
-- alteração dessas colunas feita pelo papel 'authenticated' (usuário logado via
-- anon key), evitando auto-promoção a usuario_admin. service_role ignora RLS e
-- roda sob outro papel, então o caminho admin continua funcionando.
-- (Definido na migration 20261007000000_restrict_profile_sensitive_columns.sql.)
CREATE OR REPLACE FUNCTION guard_profile_sensitive_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.role() = 'authenticated' AND (
       NEW.role           IS DISTINCT FROM OLD.role
    OR NEW.account_status  IS DISTINCT FROM OLD.account_status
    OR NEW.requested_role  IS DISTINCT FROM OLD.requested_role
  ) THEN
    RAISE EXCEPTION 'Alteracao de role/account_status/requested_role nao permitida para o proprio usuario (somente via service_role)'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_profiles_guard_sensitive ON profiles;
CREATE TRIGGER on_profiles_guard_sensitive
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION guard_profile_sensitive_columns();

-- SUBJECTS: leitura pública para usuários autenticados.
DROP POLICY IF EXISTS "select_subjects" ON subjects;
CREATE POLICY "select_subjects" ON subjects
  FOR SELECT TO authenticated USING (true);

-- GAMES: leitura pública para usuários autenticados.
-- Apenas usuários autorizados podem criar/editar/deletar jogos.
DROP POLICY IF EXISTS "select_games" ON games;
CREATE POLICY "select_games" ON games
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_games_authorized" ON games;
CREATE POLICY "insert_games_authorized" ON games
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'usuario_autorizado')
  );

DROP POLICY IF EXISTS "update_games_authorized" ON games;
CREATE POLICY "update_games_authorized" ON games
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'usuario_autorizado')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'usuario_autorizado')
  );

DROP POLICY IF EXISTS "delete_games_authorized" ON games;
CREATE POLICY "delete_games_authorized" ON games
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'usuario_autorizado')
  );

-- USER_PROGRESS: cada usuário vê apenas seu próprio progresso.
DROP POLICY IF EXISTS "select_own_progress" ON user_progress;
CREATE POLICY "select_own_progress" ON user_progress
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_progress" ON user_progress;
CREATE POLICY "insert_own_progress" ON user_progress
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_progress" ON user_progress;
CREATE POLICY "update_own_progress" ON user_progress
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_progress" ON user_progress;
CREATE POLICY "delete_own_progress" ON user_progress
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- FEEDBACK: "enviar e pronto". Com RLS habilitada e exatamente uma política
-- (só de INSERT), o usuário logado (papel 'authenticated', via chave anon) pode
-- apenas inserir a própria linha (auth.uid() = user_id) e NÃO consegue ler,
-- alterar ou apagar nenhum feedback — nem o seu. Não há política de SELECT,
-- UPDATE ou DELETE propositalmente: isso implementa, no banco, a ausência de
-- tela de histórico. Toda a leitura administrativa e a troca de status passam
-- pelo caminho service_role (lib/supabase/admin.ts), que ignora RLS.
DROP POLICY IF EXISTS "insert_own_feedback" ON feedback;
CREATE POLICY "insert_own_feedback" ON feedback
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- ÍNDICES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_games_subject_id ON games(subject_id);
CREATE INDEX IF NOT EXISTS idx_games_school_year ON games(school_year);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_game_id ON user_progress(game_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);

-- ============================================================
-- TRIGGER: criar profile automaticamente no signup
-- ============================================================
-- handle_new_user() SEMPRE insere role 'usuario_comum' (sem acesso elevado antes
-- da aprovação). Se o cadastro solicitou o papel de professor
-- (raw_user_meta_data->>'requested_role' = 'usuario_autorizado'), a conta nasce
-- com account_status 'pendente' e requested_role 'usuario_autorizado',
-- aguardando a aprovação de um admin; caso contrário nasce 'ativo' com
-- requested_role NULL. Mantém SECURITY DEFINER.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, account_status, requested_role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    'usuario_comum',
    CASE WHEN NEW.raw_user_meta_data->>'requested_role' = 'usuario_autorizado'
         THEN 'pendente' ELSE 'ativo' END,
    CASE WHEN NEW.raw_user_meta_data->>'requested_role' = 'usuario_autorizado'
         THEN 'usuario_autorizado' ELSE NULL END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
