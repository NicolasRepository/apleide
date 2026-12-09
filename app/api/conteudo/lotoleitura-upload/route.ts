import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { isAuthorized, isPending } from '@/lib/types';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Tamanho máximo aceito (5 MB). Protege o bucket público contra uploads abusivos.
const MAX_SIZE = 5 * 1024 * 1024;

// Limites de dimensão e de pixels totais para mitigar "decompression bombs":
// um arquivo pequeno em bytes pode declarar dimensões enormes e estourar a
// memória ao ser decodificado. Rejeitamos antes de qualquer gravação.
const MAX_DIMENSION = 4096;
const MAX_PIXELS = 24_000_000;

// Formato de saída único e seguro. Em vez de reaproveitar os bytes originais
// (que podem ser poliglota/malformados mesmo com cabeçalho raster válido),
// sempre REPROCESSAMOS os pixels e re-encodamos para WEBP. A extensão e o
// contentType armazenados passam a refletir o formato re-encodado.
const OUTPUT_EXT = 'webp';
const OUTPUT_MIME = 'image/webp';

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

  // A detecção por magic bytes acima já rejeitou SVG e não-raster. Agora
  // decodificamos de fato com o sharp para (1) garantir que os pixels são
  // válidos e (2) reprocessá-los, descartando qualquer payload poliglota
  // escondido após o cabeçalho. limitInputPixels e fail: 'error' protegem
  // contra imagens malformadas ou com dimensões abusivas durante o decode.
  let reencoded: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: 'error' });
    const metadata = await image.metadata();
    const width = metadata.width;
    const height = metadata.height;

    if (
      !width ||
      !height ||
      width > MAX_DIMENSION ||
      height > MAX_DIMENSION ||
      width * height > MAX_PIXELS
    ) {
      return NextResponse.json(
        { error: 'A imagem excede as dimensões máximas permitidas' },
        { status: 400 }
      );
    }

    // .rotate() aplica a orientação EXIF e, como NÃO chamamos withMetadata(),
    // todos os metadados (incluindo EXIF) são descartados no re-encode.
    reencoded = await image.rotate().webp().toBuffer();
  } catch {
    // Imagem malformada que passou pelo sniff de cabeçalho: 400, nunca 500,
    // e sem gravar nada no bucket.
    return NextResponse.json(
      { error: 'Não foi possível processar a imagem enviada' },
      { status: 400 }
    );
  }

  // Extensão e contentType refletem o formato re-encodado (WEBP), não o
  // detectado nem o nome do arquivo do cliente.
  const path = `${crypto.randomUUID()}.${OUTPUT_EXT}`;
  const admin = createSupabaseAdminClient();

  const { error: uploadError } = await admin.storage
    .from('lotoleitura-images')
    .upload(path, reencoded, { contentType: OUTPUT_MIME });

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
