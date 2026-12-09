import { NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Listagem administrativa dos feedbacks. Somente o administrador lê os envios;
// a leitura passa pelo cliente service-role (bypass de RLS), igual às demais
// rotas de admin. Nenhum erro bruto do Supabase vaza ao cliente.
export async function GET(request: Request) {
  const caller = await getRequestProfile(request);
  if (!caller || caller.role !== 'usuario_admin') {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('feedback')
    .select(
      'id, user_id, submitter_name, submitter_email, category, title, message, attachment_path, attachment_mime, status, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    console.error('admin/feedback GET falhou:', error);
    return NextResponse.json({ error: 'Erro ao carregar os feedbacks' }, { status: 500 });
  }
  return NextResponse.json({ feedbacks: data });
}
