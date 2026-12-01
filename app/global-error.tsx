'use client';

import './globals.css';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro global na aplicação:', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-50 px-4 py-16">
          <div className="w-full max-w-lg rounded-3xl border-2 border-brand-100 bg-white p-8 md:p-12 text-center shadow-xl shadow-brand-500/10">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100 text-3xl">
              ⚠️
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Algo deu errado
            </h1>
            <p className="mt-3 text-gray-500">
              Ocorreu um erro inesperado na aplicação. Você pode tentar
              novamente ou voltar ao início.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => reset()}
                className="inline-flex items-center justify-center rounded-md h-11 px-8 text-sm font-medium bg-brand-500 text-white shadow-lg shadow-brand-500/30 transition-colors hover:bg-brand-600"
              >
                Tentar novamente
              </button>
              <a
                href="/"
                className="inline-flex items-center justify-center rounded-md h-11 px-8 text-sm font-medium border border-brand-200 text-brand-600 transition-colors hover:bg-brand-50"
              >
                Ir para o início
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
