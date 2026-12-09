import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';

export const metadata: Metadata = {
  title: 'Termos de Uso — Apleide',
  description:
    'Termos de Uso do Apleide: regras para o uso da plataforma educacional de jogos por professores e alunos.',
};

export default function TermosPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            <span className="text-brand-500">Termos de Uso</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            As regras para o uso da plataforma Apleide. Ao utilizar o serviço, você concorda
            com os termos descritos abaixo.
          </p>
          <p className="mt-4 text-sm text-gray-400">Última atualização: 01/12/2026</p>
        </div>

        <div className="space-y-8">
          <section className="rounded-2xl bg-brand-50 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">1. Aceitação dos termos</h2>
            <p className="text-gray-600 leading-relaxed">
              Ao acessar e utilizar o Apleide, você declara ter lido e aceito estes Termos de Uso.
              Caso não concorde com alguma condição, pedimos que não utilize a plataforma. O uso por
              crianças deve ocorrer sempre com o acompanhamento de um professor ou responsável.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">2. Descrição do serviço</h2>
            <p className="text-gray-600 leading-relaxed">
              O Apleide é uma plataforma educacional de jogos voltada à alfabetização e ao ensino
              fundamental. Oferecemos jogos e recursos pensados para apoiar o aprendizado em sala de
              aula e em casa, com foco em acessibilidade. O serviço pode ser ajustado, ampliado ou
              ter funcionalidades alteradas a qualquer momento para melhorar a experiência.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">3. Uso por professores e alunos</h2>
            <p className="text-gray-600 leading-relaxed">
              A plataforma é destinada a professores, alunos e responsáveis. O cadastro e a gestão
              das contas de crianças em processo de alfabetização devem ser feitos e supervisionados
              por um professor ou responsável. Você é responsável por manter a confidencialidade das
              credenciais de acesso e por todas as atividades realizadas na sua conta.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">4. Conduta esperada</h2>
            <p className="text-gray-600 leading-relaxed">
              Esperamos um uso respeitoso e adequado ao contexto educacional. É proibido utilizar a
              plataforma para fins ilícitos, tentar acessar áreas ou dados de outros usuários sem
              autorização, prejudicar o funcionamento do serviço ou inserir conteúdo ofensivo. O
              descumprimento pode levar à suspensão ou ao encerramento do acesso.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">5. Propriedade do conteúdo</h2>
            <p className="text-gray-600 leading-relaxed">
              Os jogos, textos, marca e demais materiais do Apleide pertencem aos seus criadores e
              são protegidos pela legislação aplicável. O conteúdo que você cadastra na plataforma
              (por exemplo, dados de turmas ou configurações de atividades) continua sob sua
              responsabilidade, e você nos concede permissão para processá-lo apenas para operar e
              oferecer o serviço.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">6. Limitação de responsabilidade</h2>
            <p className="text-gray-600 leading-relaxed">
              O Apleide é oferecido no estado em que se encontra, com o objetivo de apoiar o
              aprendizado. Nos esforçamos para manter o serviço disponível e seguro, mas não
              garantimos que ele estará livre de interrupções ou erros. Na medida permitida pela lei,
              não nos responsabilizamos por danos decorrentes do uso ou da impossibilidade de uso da
              plataforma.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">7. Alterações dos termos</h2>
            <p className="text-gray-600 leading-relaxed">
              Estes termos podem ser atualizados periodicamente. Quando houver mudanças relevantes,
              atualizaremos a data no topo desta página. O uso contínuo da plataforma após alterações
              representa a concordância com os termos revisados. Em caso de dúvidas, entre em contato
              pela nossa{' '}
              <a href="/contato" className="text-brand-500 font-medium hover:underline">
                página de Contato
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
