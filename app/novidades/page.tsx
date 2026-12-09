import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { novidades } from '@/lib/novidades';
import { Sparkles, Wrench } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Novidades — Apleide',
  description:
    'Acompanhe as últimas novidades e melhorias do Apleide: novos jogos e ajustes pensados para professores e alunos.',
};

export default function NovidadesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4">
            <span className="text-brand-500">Novidades</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Veja o que mudou no Apleide. Reunimos aqui os novos jogos e as melhorias
            mais recentes, do mais novo para o mais antigo.
          </p>
        </div>

        <ol className="space-y-6">
          {novidades.map((novidade) => {
            const Icon = novidade.tag === 'Melhoria' ? Wrench : Sparkles;
            return (
              <li
                key={`${novidade.data}-${novidade.titulo}`}
                className="group rounded-2xl border border-brand-100 bg-white p-6 md:p-8 card-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-1">
                      <span className="text-sm text-gray-500">{novidade.data}</span>
                      {novidade.tag && (
                        <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-medium text-brand-700">
                          {novidade.tag}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">{novidade.titulo}</h2>
                    <p className="text-gray-600 leading-relaxed mt-2">
                      {novidade.descricao}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </main>

      <Footer />
    </div>
  );
}
