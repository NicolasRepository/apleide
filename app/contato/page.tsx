import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Mail, MessageCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contato — Apleide',
  description:
    'Fale com a equipe do Apleide: canais de contato para professores, responsáveis e demais usuários da plataforma.',
};

export default function ContatoPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            <span className="text-brand-500">Contato</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Precisa de ajuda ou quer enviar uma sugestão? Fale com a equipe do Apleide pelos canais
            abaixo.
          </p>
        </div>

        <div className="space-y-8">
          <section>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex gap-4 rounded-xl border-2 border-brand-100 p-5 transition-all hover:border-brand-300">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">E-mail</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Escreva para [inserir e-mail de contato] e responderemos assim que possível.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 rounded-xl border-2 border-brand-100 p-5 transition-all hover:border-brand-300">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">Outros canais</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    [inserir outros canais de contato, como redes sociais ou telefone].
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-brand-50 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Para professores e responsáveis</h2>
            <p className="text-gray-600 leading-relaxed">
              Se você é professor ou responsável e tem dúvidas sobre o cadastro, a gestão das contas
              das crianças ou o uso da plataforma em sala de aula, utilize os canais acima. Para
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
