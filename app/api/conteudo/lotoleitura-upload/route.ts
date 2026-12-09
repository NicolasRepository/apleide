import { NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { isAuthorized, isPending } from '@/lib/types';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Tamanho máximo aceito (5 MB). Protege o bucket público contra uploads abusivos.
const MAX_SIZE = 5 * 1024 * 1024;

// Tipos raster permitidos: validamos pelos bytes reais (magic numbers), nunca
// pelo Content-Type declarado nem pela extensão do nome do arquivo (que vêm do
// navegador e não são confiáveis). SVG é intencionalmente REJEITADO por poder
// carregar script e ser servido publicamente.
type DetectedImage = { ext: string; mime: string };

function detectRasterImage(bytes: Uint8Array): DetectedImage | null {
  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // GIF: 47 49 46 38 ("GIF8")
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return { ext: 'gif', mime: 'image/gif' };
  }
  // WEBP: "RIFF" (0..3) .... "WEBP" (8..11)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export async function POST(request: Request) {
  // Autorização feita NO SERVIDOR: o navegador não é mais confiado para decidir
  // quem pode escrever no bucket público. Exige Bearer token válido de um
  // usuario_autorizado/usuario_admin.
  const caller = await getRequestProfile(request);
  // Defesa em profundidade para o estado 'pendente': uma conta pendente nunca
  // pode escrever no bucket, mesmo que alguma checagem de papel passasse. Um
  // professor pendente já tem role 'usuario_comum' e falha em isAuthorized, mas
  // a rejeição explícita documenta e garante a intenção.
  if (!caller || isPending(caller) || !isAuthorized(caller.role)) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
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

  const word = String(form.get('word') ?? '').trim();
  const literacyLevelId = String(form.get('literacy_level_id') ?? '').trim();
  const file = form.get('image');

  if (!word) {
    return NextResponse.json({ error: 'Preencha a palavra' }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Selecione uma imagem' }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: 'A imagem está vazia' }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: 'A imagem excede o tamanho máximo de 5 MB' },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectRasterImage(bytes);

  if (!detected) {
    // Cobre SVG, HTML, texto e qualquer conteúdo que não bata com uma
    // assinatura raster conhecida, independente do Content-Type/nome enviado.
    return NextResponse.json(
      { error: 'Arquivo inválido. Envie uma imagem JPEG, PNG, GIF ou WEBP.' },
      { status: 400 }
    );
  }

  // Esta imagem é PÚBLICA e renderizada INLINE no jogo (lotoleitura_words.image_url),
  // então NÃO a transformamos em download-only. A base de segurança para o serving
  // inline é a allowlist estrita por magic byte (JPEG/PNG/GIF/WEBP; SVG rejeitado
  // acima) somada ao cap de tamanho: formatos raster permitidos não executam script
  // dentro de um <img>. Guardamos os BYTES ORIGINAIS validados, com extensão e
  // contentType derivados do magic byte detectado (nunca do nome/Content-Type do
  // cliente).
  //
  // Trade-off explícito: sem o re-encode, o EXIF e demais metadados são RETIDOS e
  // não há recompressão dos pixels.
  const path = `${crypto.randomUUID()}.${detected.ext}`;
  const admin = createSupabaseAdminClient();

  const { error: uploadError } = await admin.storage
    .from('lotoleitura-images')
    .upload(path, bytes, { contentType: detected.mime });

  if (uploadError) {
    console.error('lotoleitura-upload upload falhou:', uploadError);
    return NextResponse.json({ error: 'Erro ao enviar a imagem' }, { status: 500 });
  }

  const { data: publicUrl } = admin.storage.from('lotoleitura-images').getPublicUrl(path);

  const { error: insertError } = await admin.from('lotoleitura_words').insert({
    word,
    image_url: publicUrl.publicUrl,
    literacy_level_id: literacyLevelId || null,
  });

  if (insertError) {
    console.error('lotoleitura-upload insert falhou:', insertError);
    return NextResponse.json({ error: 'Erro ao cadastrar a palavra' }, { status: 500 });
  }

  return NextResponse.json({ success: true, image_url: publicUrl.publicUrl, path });
}
