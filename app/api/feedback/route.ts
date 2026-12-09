import { NextRequest, NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { MAX_ATTACHMENT_SIZE, detectRasterImage, isPdf } from '@/lib/feedback/attachment';

// Envio da caixa de feedback (reclamação/sugestão/bug) por qualquer usuário
// logado. É "enviar e pronto": não há histórico para o usuário; só o
// administrador lê os envios na área administrativa.
//
// Segurança:
//   - Autorização NO SERVIDOR via getRequestProfile (sessão em cookie ou Bearer).
//     Qualquer usuário autenticado pode enviar (aluno OU professor, inclusive
//     professor ainda 'pendente'): o requisito é "logado + e-mail confirmado",
//     não aprovação. A confirmação de e-mail é obrigatória para login neste
//     projeto, então uma sessão válida já implica e-mail confirmado (ver nota
//     no POST, onde o caller é resolvido).
//   - Guarda CSRF same-origin (Sec-Fetch-Site/Origin), igual a /api/me/delete.
//   - Anexo OPCIONAL validado pelos bytes reais (magic numbers): imagens raster
//     (JPEG/PNG/GIF/WEBP) e PDF são guardados com os BYTES ORIGINAIS num bucket
//     PRIVADO. A imagem recebe o mesmo tratamento do PDF: nunca renderiza inline
//     na origem do site; é entregue apenas por URL assinada de vida curta com
//     Content-Disposition: attachment (download forçado), então não há vetor de
//     execução inline e não é preciso re-encodar os pixels. O tipo/extensão vêm
//     SEMPRE do magic byte detectado, nunca do nome/Content-Type do cliente. SVG
//     e desconhecidos são rejeitados. Nenhum erro bruto do Supabase vaza.

const VALID_CATEGORIES = ['reclamacao', 'sugestao', 'bug'];
const MAX_TITLE_LENGTH = 150;
const MAX_MESSAGE_LENGTH = 4000;
const BUCKET = 'feedback-anexos';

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

export async function POST(request: NextRequest) {
  if (isCrossSite(request)) {
    return NextResponse.json({ error: 'Origem não permitida' }, { status: 403 });
  }

  // Requisito do usuário: "logado E com e-mail confirmado". Neste projeto a
  // confirmação de e-mail é OBRIGATÓRIA para fazer login (corrigido
  // recentemente): o Supabase só emite uma sessão válida depois que
  // email_confirmed_at está preenchido. Logo, qualquer sessão autenticada que
  // chega aqui já tem o e-mail confirmado por construção, e gatear em
  // "autenticado" é equivalente a gatear em "autenticado + e-mail confirmado".
  // Não repetimos a verificação de email_confirmed_at para não adicionar uma
  // leitura redundante; a garantia vive na configuração do projeto + no fluxo
  // de login, e esta nota a documenta.
  const caller = await getRequestProfile(request);
  if (!caller) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Envio inválido. Esperado multipart/form-data.' },
      { status: 400 }
    );
  }

  const category = String(form.get('category') ?? '').trim();
  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: 'Categoria inválida' }, { status: 400 });
  }

  const title = String(form.get('title') ?? '').trim();
  if (!title) {
    return NextResponse.json({ error: 'Escreva um título' }, { status: 400 });
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return NextResponse.json(
      { error: 'Título muito longo (máx. 150 caracteres)' },
      { status: 400 }
    );
  }

  const message = String(form.get('message') ?? '').trim();
  if (!message) {
    return NextResponse.json({ error: 'Escreva sua mensagem' }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: 'Mensagem muito longa (máx. 4000 caracteres)' },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();

  // Snapshot de quem enviou (envio identificado): nome/e-mail do perfil.
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('full_name, email')
    .eq('id', caller.id)
    .maybeSingle();

  if (profileError) {
    console.error('feedback POST leitura de perfil falhou:', profileError);
    return NextResponse.json({ error: 'Erro ao enviar o feedback' }, { status: 500 });
  }

  const submitterName = (profile?.full_name as string | null) ?? null;
  // profiles.email é NOT NULL (preenchido a partir de auth.users no cadastro) e a
  // coluna feedback.submitter_email também é NOT NULL: por isso tipamos como
  // string e NÃO usamos `?? null`, mantendo rota e schema de acordo.
  const submitterEmail = profile?.email as string;

  // Anexo OPCIONAL (campo 'anexo').
  let attachmentPath: string | null = null;
  let attachmentMime: string | null = null;
  const file = form.get('anexo');

  if (file instanceof File) {
    if (file.size === 0) {
      return NextResponse.json({ error: 'O arquivo está vazio' }, { status: 400 });
    }
    if (file.size > MAX_ATTACHMENT_SIZE) {
      return NextResponse.json(
        { error: 'O anexo excede o tamanho máximo de 10 MB' },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let uploadBody: Buffer | Uint8Array;

    const detected = detectRasterImage(bytes);

    if (detected) {
      // Imagem raster: guardamos os BYTES ORIGINAIS, exatamente como o PDF. Não
      // re-encodamos porque o anexo nunca renderiza inline na origem do site: ele
      // vive em bucket PRIVADO e só é servido por URL assinada com download
      // forçado (ver rota de anexo do admin), então não há vetor de execução
      // inline. O tipo/extensão vêm do magic byte detectado, nunca do nome/
      // Content-Type enviados pelo cliente.
      uploadBody = bytes;
      attachmentMime = detected.mime;
      attachmentPath = `${crypto.randomUUID()}.${detected.ext}`;
    } else if (isPdf(bytes)) {
      // PDF guardado com os bytes originais. A neutralização de qualquer script
      // embutido acontece no download: o anexo vive em bucket PRIVADO e é servido
      // via URL assinada com Content-Disposition: attachment (ver rota de anexo
      // do admin).
      uploadBody = bytes;
      attachmentMime = 'application/pdf';
      attachmentPath = `${crypto.randomUUID()}.pdf`;
    } else {
      // Cobre SVG, HTML, poliglotas e qualquer tipo desconhecido por magic byte,
      // nunca por extensão/Content-Type.
      return NextResponse.json(
        { error: 'Arquivo inválido. Envie um PDF ou imagem JPEG, PNG, GIF ou WEBP.' },
        { status: 400 }
      );
    }

    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(attachmentPath, uploadBody, { contentType: attachmentMime });

    if (uploadError) {
      console.error('feedback POST upload falhou:', uploadError);
      return NextResponse.json({ error: 'Erro ao enviar o anexo' }, { status: 500 });
    }
  }

  const { error: insertError } = await admin.from('feedback').insert({
    user_id: caller.id,
    submitter_name: submitterName,
    submitter_email: submitterEmail,
    category,
    title,
    message,
    attachment_path: attachmentPath,
    attachment_mime: attachmentMime,
  });

  if (insertError) {
    console.error('feedback POST insert falhou:', insertError);
    return NextResponse.json({ error: 'Erro ao enviar o feedback' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
