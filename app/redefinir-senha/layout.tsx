import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Redefinir senha',
  description: 'Defina uma nova senha para a sua conta Apleide.',
};

export default function RedefinirSenhaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
