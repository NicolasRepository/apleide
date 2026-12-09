import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Jogos',
  description: 'Explore os jogos educacionais do Apleide e continue aprendendo brincando.',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
