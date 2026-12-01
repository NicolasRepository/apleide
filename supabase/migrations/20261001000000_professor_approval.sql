/*
# Apleide — Aprovação de Professor (conta pendente)

## Resumo
Adiciona o estado de "conta pendente" para que um cadastro que solicita o papel
de professor (usuario_autorizado) seja criado SEM acesso elevado e fique
aguardando a aprovação de um administrador.

Regra central: o papel (role) continua sendo um dos três valores existentes.
O estado de pendência NÃO é um novo papel; ele é carregado pela coluna
account_status. Enquanto a conta estiver 'pendente', o perfil tem
role = 'usuario_comum' e, portanto, somente acesso comum. O acesso de professor
só é liberado quando um administrador troca o role para 'usuario_autorizado'.

## Alterações
1. profiles.account_status TEXT NOT NULL DEFAULT 'ativo'
   CHECK (account_status IN ('ativo','pendente')).
2. profiles.requested_role TEXT CHECK ('usuario_comum','usuario_autorizado') —
   registra qual papel o usuário solicitou no cadastro (NULL quando não
   solicitou nada). 'usuario_admin' não é solicitável pelo cadastro.
3. Backfill explícito: qualquer linha sem account_status vira 'ativo'.
4. handle_new_user() atualizada (CREATE OR REPLACE): sempre insere
   role = 'usuario_comum'; se raw_user_meta_data->>'requested_role' for
   'usuario_autorizado', marca account_status = 'pendente' e
   requested_role = 'usuario_autorizado'; caso contrário, account_status =
   'ativo' e requested_role = NULL.

## Notas
- Idempotente (ADD COLUMN IF NOT EXISTS / CREATE OR REPLACE FUNCTION) e NÃO
  destrutiva: nenhuma tabela, coluna, dado, política RLS ou constraint de role
  é removida ou enfraquecida. O DEFAULT 'ativo' garante que os usuários JÁ
  existentes no banco permaneçam ativos/aprovados, sem gatear ninguém
  retroativamente.
- A constraint profiles_role_check permanece inalterada (ainda apenas os três
  papéis). As políticas RLS existentes, que são baseadas em role, continuam
  corretas: um professor pendente tem role 'usuario_comum' e só acesso comum.
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- 1. account_status: idempotente, DEFAULT 'ativo' mantém linhas existentes ativas
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'ativo'
  CHECK (account_status IN ('ativo', 'pendente'));

-- 2. requested_role: papel solicitado no cadastro (NULL = nenhum). O cadastro
--    só consegue solicitar 'usuario_comum' (aluno) ou 'usuario_autorizado'
--    (professor); 'usuario_admin' nunca é solicitável, então a CHECK admite
--    apenas os dois valores alcançáveis. O DROP/ADD nomeado mantém a migration
--    idempotente e garante que a constraint estreitada seja aplicada mesmo se a
--    coluna já existir de uma execução anterior.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS requested_role TEXT;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_requested_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_requested_role_check
  CHECK (requested_role IN ('usuario_comum', 'usuario_autorizado'));

-- 3. Backfill (belt-and-suspenders): garante que nada fique sem account_status
UPDATE profiles SET account_status = 'ativo' WHERE account_status IS NULL;

-- 4. handle_new_user(): cria o profile no signup. SEMPRE insere
--    role 'usuario_comum' (sem acesso elevado antes da aprovação). O pedido de
--    professor é registrado apenas em account_status/requested_role.
--    Mantém SECURITY DEFINER e o tratamento de full_name/email originais.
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

-- Preserva o trigger existente apontando para a função recriada.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
