import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Enviar feedback',
  description: 'Envie sugestões, dúvidas ou relatos de problemas para a equipe do Apleide.',
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
