// Validação compartilhada de anexos do feedback.
//
// As checagens aqui são feitas SEMPRE pelos bytes reais (magic numbers), nunca
// pelo Content-Type declarado nem pela extensão do nome do arquivo (ambos vêm
// do navegador e não são confiáveis). A detecção raster é idêntica à da rota
// app/api/conteudo/lotoleitura-upload/route.ts; o PDF é aceito apenas quando os
// primeiros bytes são a assinatura '%PDF-'. SVG e qualquer outro tipo não batem
// com nenhuma assinatura e são, portanto, rejeitados implicitamente.

// Tamanho máximo aceito para o anexo (10 MB).
export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

// Limites de dimensão e de pixels totais para mitigar "decompression bombs":
// um arquivo pequeno em bytes pode declarar dimensões enormes e estourar a
// memória ao ser decodificado. Rejeitamos antes de qualquer gravação.
export const MAX_DIMENSION = 4096;
export const MAX_PIXELS = 24_000_000;

// Tipos raster permitidos, detectados pelos bytes reais.
export type DetectedImage = { ext: string; mime: string };

export function detectRasterImage(bytes: Uint8Array): DetectedImage | null {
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

// PDF: os primeiros 5 bytes são o ASCII '%PDF-' (25 50 44 46 2D).
export function isPdf(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}
