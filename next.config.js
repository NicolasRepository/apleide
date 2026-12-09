/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  experimental: {
    serverComponentsExternalPackages: ['sharp'],
    // O binario nativo do sharp (@img/sharp-linux-x64) e carregado por um require
    // dinamico cujo nome do pacote e montado em runtime (process.platform/arch/libc).
    // O tracing estatico do @vercel/nft nao enxerga esse require, entao o .node nao
    // e copiado para a funcao serverless (presente no build, ausente em runtime =>
    // 500 "Could not load the sharp module using the linux-x64 runtime").
    // outputFileTracingIncludes forca esses arquivos para dentro das funcoes das
    // rotas que usam sharp.
    outputFileTracingIncludes: {
      '/api/feedback': [
        'node_modules/sharp/**/*',
        'node_modules/@img/sharp-linux-x64/**/*',
        'node_modules/@img/sharp-libvips-linux-x64/**/*',
      ],
      '/api/conteudo/lotoleitura-upload': [
        'node_modules/sharp/**/*',
        'node_modules/@img/sharp-linux-x64/**/*',
        'node_modules/@img/sharp-libvips-linux-x64/**/*',
      ],
    },
  },
};

module.exports = nextConfig;
