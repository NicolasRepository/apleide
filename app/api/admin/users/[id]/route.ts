import { NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const VALID_ROLES = ['usuario_comum', 'usuario_autorizado', 'usuario_admin'];

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const caller = await getRequestProfile(request);
  if (!caller || caller.role !== 'usuario_admin') {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
  }

  const body = await request.json();
  const admin = createSupabaseAdminClient();

  // Aprovação/liberação de professor pendente: o administrador tem poder total
  // e a ação é imediata, sem necessidade de confirmação por e-mail.
  if (body?.approve === true) {
    const { error } = await admin
      .from('profiles')
      .update({
        role: 'usuario_autorizado',
        account_status: 'ativo',
        requested_role: null,
      })
      .eq('id', params.id);

    if (error) {
      console.error('admin/users/[id] PATCH approve falhou:', error);
      return NextResponse.json({ error: 'Erro ao atualizar usuário' }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  const { role } = body;
  if (!VALID_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Role inválida' }, { status: 400 });
  }

  // Uma troca manual de role pelo administrador também libera a conta: o
  // administrador tem poder total, então qualquer edição de role encerra a
  // pendência (account_status volta para 'ativo' e requested_role é limpo).
  // Isso vale inclusive para rebaixamentos, pois uma conta cujo papel foi
  // definido manualmente não deve permanecer "pendente de aprovação".
  const { error } = await admin
    .from('profiles')
    .update({ role, account_status: 'ativo', requested_role: null })
    .eq('id', params.id);

  if (error) {
    console.error('admin/users/[id] PATCH role falhou:', error);
    return NextResponse.json({ error: 'Erro ao atualizar usuário' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const caller = await getRequestProfile(request);
  if (!caller || caller.role !== 'usuario_admin') {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
  }

  // O administrador mantém poder total, mas não deve apagar a própria conta
  // por acidente a partir desta tela.
  if (params.id === caller.id) {
    return NextResponse.json(
      { error: 'Você não pode apagar a sua própria conta por aqui' },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  // A linha em profiles é removida automaticamente via ON DELETE CASCADE
  // a partir de auth.users.
  const { error } = await admin.auth.admin.deleteUser(params.id);

  if (error) {
    console.error('admin/users/[id] DELETE falhou:', error);
    return NextResponse.json({ error: 'Erro ao remover usuário' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
