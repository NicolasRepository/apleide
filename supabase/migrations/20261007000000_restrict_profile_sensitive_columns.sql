/*
# Apleide — Protege colunas sensíveis de profiles contra escalonamento de privilégio

## Resumo
Impede que um usuário autenticado comum altere, na própria linha de
public.profiles, as colunas sensíveis que controlam acesso:
role, account_status e requested_role.

A política RLS `update_own_profile` permite que o dono da linha
(auth.uid() = id) faça UPDATE sem restrição de coluna. Como a migration
20260928 passou a aceitar role = 'usuario_admin' na constraint
profiles_role_check, qualquer usuário autenticado poderia executar, via a
chave anon pública, algo como:

  update profiles set role = 'usuario_admin' where id = auth.uid();

e se auto-promover a administrador (itens 08 e 14 da auditoria).

A escrita legítima de role/account_status/requested_role acontece SOMENTE pelo
caminho service_role das rotas admin (app/api/admin/users/[id]/route.ts via
lib/supabase/admin.ts). O service_role ignora RLS e roda sob um papel diferente
de 'authenticated'. O cadastro também já é seguro: handle_new_user() força
role = 'usuario_comum'.

## Alterações
1. Função SECURITY DEFINER guard_profile_sensitive_columns(): trigger
   BEFORE UPDATE em public.profiles que levanta exceção quando
   role, account_status ou requested_role mudam E o chamador é o papel
   'authenticated' (ou seja, a sessão de um usuário logado via anon key).
   Quando o chamador é service_role (auth.role() <> 'authenticated'), a
   mudança passa normalmente, preservando o caminho admin.
2. Trigger on_profiles_guard_sensitive BEFORE UPDATE em profiles. O nome começa
   com "on_profiles_g", que ordena ANTES de "on_profiles_updated" (o touch de
   updated_at da migration 20260930000000), então o guard roda primeiro e
   rejeita a alteração proibida antes de qualquer efeito colateral.

## Notas
- Idempotente: CREATE OR REPLACE FUNCTION + DROP TRIGGER IF EXISTS antes do
  CREATE TRIGGER. Seguro reexecutar.
- Não destrutiva: a política RLS `update_own_profile` permanece intacta, então
  o usuário continua podendo editar seus campos NÃO sensíveis (full_name,
  avatar_url) na própria linha. As políticas select_own_profile /
  insert_own_profile e as de games/user_progress não são tocadas.
- search_path fixado (public, pg_temp) no mesmo estilo de
  sync_profile_from_auth_user() (20260930000000): como a função roda com os
  privilégios do dono (SECURITY DEFINER), pinar o search_path evita que um
  search_path de sessão controlado pelo chamador sombreie os objetos
  referenciados.
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- 1. Função guard: bloqueia mudança de colunas sensíveis quando o chamador é um
--    usuário autenticado comum. service_role (rotas admin) não é 'authenticated'
--    e passa adiante sem bloqueio.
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

-- 2. Trigger BEFORE UPDATE. Nome ordena antes de on_profiles_updated para que o
--    guard rode primeiro.
DROP TRIGGER IF EXISTS on_profiles_guard_sensitive ON profiles;
CREATE TRIGGER on_profiles_guard_sensitive
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION guard_profile_sensitive_columns();
