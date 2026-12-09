import { NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Link de download do anexo de um feedback, só para o administrador.
//
// O bucket 'feedback-anexos' é PRIVADO: o arquivo nunca tem URL pública. Aqui
// geramos uma URL assinada de vida curta (60s) com { download: true }, que faz
// o Supabase servir o arquivo com Content-Disposition: attachment. Isso força o
// navegador a BAIXAR o arquivo em vez de renderizá-lo inline — é o que
// neutraliza qualquer script embutido num PDF: ele nunca executa na origem do
// site. Nenhum erro bruto do Supabase vaza ao cliente.
const BUCKET = 'feedback-anexos';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const caller = await getRequestProfile(request);
  if (!caller || caller.role !== 'usuario_admin') {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();

  const { data: row, error: rowError } = await admin
    .from('feedback')
    .select('attachment_path')
    .eq('id', params.id)
    .maybeSingle();

  if (rowError) {
    console.error('admin/feedback/[id]/anexo leitura falhou:', rowError);
    return NextResponse.json({ error: 'Erro ao gerar o link do anexo' }, { status: 500 });
  }

  const path = (row?.attachment_path as string | null) ?? null;
  if (!path) {
    return NextResponse.json({ error: 'Anexo não encontrado' }, { status: 404 });
  }

  const { data, error } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(path, 60, { download: true });

  if (error || !data?.signedUrl) {
    console.error('admin/feedback/[id]/anexo signed url falhou:', error);
    return NextResponse.json({ error: 'Erro ao gerar o link do anexo' }, { status: 500 });
  }

  return NextResponse.json({ url: data.signedUrl });
}
