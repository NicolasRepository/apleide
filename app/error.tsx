'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home, RotateCcw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro na aplicação:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-50 px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border-2 border-brand-100 bg-white p-8 md:p-12 text-center shadow-xl shadow-brand-500/10">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100 text-3xl">
          ⚠️
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
          Algo deu errado
        </h1>
        <p className="mt-3 text-gray-500">
          Encontramos um problema ao carregar esta página. Você pode tentar
          novamente ou voltar ao início.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            onClick={() => reset()}
            className="bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/30"
          >
            <RotateCcw className="mr-2 h-5 w-5" />
            Tentar novamente
          </Button>
          <Link href="/">
            <Button
              size="lg"
              variant="outline"
              className="border-brand-200 text-brand-600 hover:bg-brand-50"
            >
              <Home className="mr-2 h-5 w-5" />
              Ir para o início
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
