/*
# Apleide — Configurações de Conta (Perfil)

## Resumo
Mantém a linha em public.profiles consistente quando o usuário altera nome ou
e-mail pelos fluxos de configuração de conta (Supabase auth.updateUser).

O trigger handle_new_user() só dispara no INSERT de auth.users, então
profiles.email e profiles.full_name ficam desatualizados após uma atualização
em auth.users. Esta migration fecha essa lacuna e adiciona rastreio de
updated_at em profiles.

## Alterações
1. profiles.updated_at (TIMESTAMPTZ) + trigger BEFORE UPDATE que o atualiza.
2. Função SECURITY DEFINER + trigger AFTER UPDATE em auth.users que sincroniza
   email e full_name para public.profiles. A função SECURITY DEFINER fixa o
   search_path (public, pg_temp) como proteção; o nome é fonte única da
   verdade a partir de auth.users (o cliente não grava profiles diretamente).

## Notas
- Não destrutiva: nenhuma tabela, coluna ou dado é removido; não altera
  user_progress, games nem as políticas RLS existentes.
- O envio real de e-mail (confirmação de troca de e-mail e redefinição de
  senha) depende do SMTP do Supabase (Brevo) configurado FORA deste
  repositório, conforme AGENTS.md. Esta migration apenas mantém os dados do
  perfil consistentes; não trata entrega de e-mail.
*/

-- 1. Coluna updated_at em profiles (idempotente)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2. Touch trigger: mantém profiles.updated_at atualizado em cada UPDATE
CREATE OR REPLACE FUNCTION set_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
  SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_profiles_updated ON profiles;
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_profiles_updated_at();

-- 3. Sincroniza email / full_name de auth.users para public.profiles após UPDATE.
--    SECURITY DEFINER (mesmo estilo de handle_new_user) para ignorar RLS.
--    search_path fixado (public, pg_temp): como a função roda com os
--    privilégios do dono, pinar o search_path evita que um search_path de
--    sessão controlado pelo chamador sombreie os objetos referenciados.
CREATE OR REPLACE FUNCTION sync_profile_from_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET email     = NEW.email,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', public.profiles.full_name)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_profile_from_auth_user();
