// Declarações de tipos para imports de arquivos de imagem.
//
// O Next.js gera essas declarações em `next-env.d.ts` durante `next dev`/
// `next build`, mas esse arquivo não é versionado (está no .gitignore) e não
// existe quando o CI roda `tsc --noEmit` isoladamente. Sem elas, importar uma
// imagem (ex.: `import logo from '@/components/site/logo.png'`) falha com
// TS2307. Esta referência traz os tipos de imagem do próprio Next (que tipam
// o import como StaticImageData), mantendo o comportamento idêntico ao do build.
/// <reference types="next/image-types/global" />
