import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contato — Apleide',
  description:
    'Fale com a equipe do Apleide: canais de contato para professores, responsáveis e demais usuários da plataforma.',
};

export default function ContatoPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4">
            <span className="text-brand-500">Contato</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Precisa de ajuda ou quer enviar uma sugestão? Fale com a equipe do Apleide pelo e-mail
            abaixo.
          </p>
        </div>

        <div className="space-y-8">
          <section>
            <div className="max-w-md">
              <div className="group flex gap-4 rounded-2xl border border-brand-100 bg-white p-5 card-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">E-mail</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Escreva para nicolasalmeidafaria@gmail.com e responderemos assim que possível.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-brand-100/40 p-8 card-soft">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Para professores e responsáveis</h2>
            <p className="text-gray-600 leading-relaxed">
              Se você é professor ou responsável e tem dúvidas sobre o cadastro, a gestão das contas
              das crianças ou o uso da plataforma em sala de aula, utilize o e-mail acima. Para
              assuntos relacionados à privacidade e à proteção de dados, consulte a nossa{' '}
              <a href="/privacidade" className="text-brand-500 font-medium hover:underline">
                Política de Privacidade
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
