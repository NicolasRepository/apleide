import Link from 'next/link';
import Image from 'next/image'; 
import logo from '@/components/site/logo.png';

export function Footer() {
  return (
    <footer className="no-print border-t border-brand-100 bg-gradient-to-b from-white to-brand-50/40">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Image
            src={logo}
            alt="Apleide"
            className="h-10 w-10 object-contain"
            priority
            />
            <span className="font-logo text-lg font-bold tracking-tight text-brand-500">
              Apleide
            </span>
          </div>

          <div className="flex flex-col items-center gap-4 md:items-end">
            <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-500 md:justify-end">
              <Link href="/sobre" className="hover:text-brand-600 transition-colors">
                Sobre
              </Link>
              <Link href="/dashboard" className="hover:text-brand-600 transition-colors">
                Jogos
              </Link>
              <Link href="/novidades" className="hover:text-brand-600 transition-colors">
                Novidades
              </Link>
              <Link href="/termos" className="hover:text-brand-600 transition-colors">
                Termos de Uso
              </Link>
              <Link href="/privacidade" className="hover:text-brand-600 transition-colors">
                Política de Privacidade
              </Link>
              <Link href="/cookies" className="hover:text-brand-600 transition-colors">
                Cookies
              </Link>
              <Link href="/contato" className="hover:text-brand-600 transition-colors">
                Contato
              </Link>
            </nav>
            <span className="text-sm text-gray-400">
              © 2026 <span className="font-logo font-bold text-brand-500">Apleide</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
