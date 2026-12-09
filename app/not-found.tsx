import Link from 'next/link';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Button } from '@/components/ui/button';
import { Home, LayoutGrid } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-50 px-4 py-16">
        <div className="w-full max-w-lg rounded-3xl border-2 border-brand-100 bg-white p-8 md:p-12 text-center shadow-xl shadow-brand-500/10">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100 text-4xl font-bold text-brand-600">
            404
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            Página não encontrada
          </h1>
          <p className="mt-3 text-gray-500">
            A página que você procura não existe ou foi movida. Vamos voltar a
            aprender brincando?
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/">
              <Button
                size="lg"
                className="bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/30"
              >
                <Home className="mr-2 h-5 w-5" />
                Ir para o início
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button
                size="lg"
                variant="outline"
                className="border-brand-200 text-brand-600 hover:bg-brand-50"
              >
                <LayoutGrid className="mr-2 h-5 w-5" />
                Ver os jogos
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
