import { NextRequest, NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Exclusão da própria conta pelo usuário logado.
// A autenticação usa o mesmo padrão das rotas de administração: o token é lido
// do cabeçalho Authorization (Bearer), pois a sessão deste app vive no storage
// do navegador e não em um cookie sb-access-token. A remoção é imediata via
// cliente service-role. A conta do administrador nunca depende desta rota.
async function handleDelete(request: NextRequest) {
  try {
    const caller = await getRequestProfile(request);
    if (!caller) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin.auth.admin.deleteUser(caller.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  return handleDelete(request);
}

export async function POST(request: NextRequest) {
  return handleDelete(request);
}
