import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Entrar',
  description:
    'Acesse sua conta Apleide para continuar aprendendo com jogos educacionais de alfabetização e ensino fundamental.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
