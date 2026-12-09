import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/lib/auth-context';
import { Toaster } from '@/components/ui/toaster';
import { CookieConsent } from '@/components/site/CookieConsent';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apleide.vercel.app'),
  title: {
    default: 'Apleide — Plataforma Educacional de Jogos',
    template: '%s — Apleide',
  },
  description:
    'Apleide: jogos educacionais para alfabetização e ensino fundamental. Aprenda brincando!',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Apleide',
    description: 'Jogos educacionais para alfabetização e ensino fundamental.',
    locale: 'pt_BR',
    type: 'website',
    siteName: 'Apleide',
    images: [{ url: '/og-image.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [{ url: '/og-image.png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <AuthProvider>
          {children}
          <Toaster />
          <CookieConsent />
        </AuthProvider>
      </body>
    </html>
  );
}
