import { NextRequest, NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Atualização do status de um feedback pelo administrador (novo/lido/resolvido).
// Rota mutante: além da porta de admin, aplica a guarda CSRF same-origin.
const VALID_STATUS = ['novo', 'lido', 'resolvido'];

// Bloqueia requisições cross-site. Permissivo quando os cabeçalhos estão
// ausentes, pois um fetch legítimo same-origin pode omitir Origin.
function isCrossSite(request: NextRequest): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return true;
  }

  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return true;
  }

  return false;
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (isCrossSite(request)) {
    return NextResponse.json({ error: 'Origem não permitida' }, { status: 403 });
  }

  const caller = await getRequestProfile(request);
  if (!caller || caller.role !== 'usuario_admin') {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
  }

  const body = await request.json();
  const status = body?.status;
  if (!VALID_STATUS.includes(status)) {
    return NextResponse.json({ error: 'Status inválido' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  // .select('id') devolve as linhas afetadas pelo UPDATE. Como o update().eq()
  // casa zero linhas silenciosamente para um id inexistente, usamos o retorno
  // para diferenciar sucesso (1 linha) de "não encontrado" (0 linhas) e evitar
  // reportar success para um id que não existe.
  const { data, error } = await admin
    .from('feedback')
    .update({ status })
    .eq('id', params.id)
    .select('id');

  if (error) {
    console.error('admin/feedback/[id] PATCH falhou:', error);
    return NextResponse.json({ error: 'Erro ao atualizar o feedback' }, { status: 500 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'Feedback não encontrado' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
