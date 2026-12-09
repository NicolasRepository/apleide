import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Criar conta',
  description:
    'Crie sua conta gratuita no Apleide e tenha acesso aos jogos educacionais de alfabetização e ensino fundamental.',
};

export default function CadastroLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
