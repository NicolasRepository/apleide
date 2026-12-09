import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';

export const metadata: Metadata = {
  title: 'Política de Cookies — Apleide',
  description:
    'Política de Cookies do Apleide: como usamos cookies e armazenamento essenciais para autenticação e sessão.',
};

export default function CookiesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            <span className="text-brand-500">Política de Cookies</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Como o Apleide utiliza cookies e armazenamento no seu navegador para que a plataforma
            funcione corretamente.
          </p>
          <p className="mt-4 text-sm text-gray-400">Última atualização: 01/12/2026</p>
        </div>

        <div className="space-y-8">
          <section className="rounded-2xl bg-brand-50 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">O que são cookies</h2>
            <p className="text-gray-600 leading-relaxed">
              Cookies são pequenos arquivos de texto que um site guarda no seu navegador. Eles ajudam
              a lembrar informações entre as páginas e sessões, como o fato de você já estar
              autenticado. Além dos cookies, aplicações web também podem usar formas de armazenamento
              local do navegador para o mesmo propósito.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Cookies essenciais</h2>
            <p className="text-gray-600 leading-relaxed">
              O Apleide utiliza apenas cookies e armazenamento essenciais ao funcionamento do serviço.
              Eles são necessários para a autenticação e para manter a sua sessão ativa por meio do
              Supabase, o serviço que cuida do login e do banco de dados. Sem esses recursos, não é
              possível entrar na plataforma nem manter você conectado enquanto usa os jogos.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Sem publicidade ou rastreamento</h2>
            <p className="text-gray-600 leading-relaxed">
              No momento, o Apleide não exibe anúncios, não faz monetização e não utiliza cookies de
              publicidade ou de rastreamento de terceiros. Caso isso mude no futuro, atualizaremos
              esta página e informaremos os usuários.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Como gerenciar cookies</h2>
            <p className="text-gray-600 leading-relaxed">
              Você pode gerenciar ou apagar cookies a qualquer momento nas configurações do seu
              navegador. Vale lembrar que, como os cookies do Apleide são essenciais, bloqueá-los pode
              impedir o login e o uso normal da plataforma. Consulte a ajuda do seu navegador (Chrome,
              Firefox, Edge, Safari, entre outros) para saber como visualizar e remover cookies.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
