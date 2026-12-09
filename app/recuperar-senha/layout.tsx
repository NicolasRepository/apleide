import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Recuperar senha',
  description: 'Recupere o acesso à sua conta Apleide e redefina sua senha com segurança.',
};

export default function RecuperarSenhaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
