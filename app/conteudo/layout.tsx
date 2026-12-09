import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Criar conteúdo',
  description: 'Crie e gerencie conteúdos educacionais na plataforma Apleide.',
};

export default function ConteudoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
