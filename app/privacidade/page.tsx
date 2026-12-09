import type { Metadata } from 'next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';

export const metadata: Metadata = {
  title: 'Política de Privacidade — Apleide',
  description:
    'Política de Privacidade do Apleide: como tratamos os dados pessoais de professores, alunos e responsáveis, em conformidade com a LGPD.',
};

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 md:px-6 md:py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            <span className="text-brand-500">Política de Privacidade</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Como coletamos, usamos e protegemos os dados de quem utiliza o Apleide. Este texto é
            informativo e não constitui aconselhamento jurídico.
          </p>
          <p className="mt-4 text-sm text-gray-400">Última atualização: 01/12/2026</p>
        </div>

        <div className="space-y-8">
          <section className="rounded-2xl bg-brand-50 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Nosso compromisso e a LGPD</h2>
            <p className="text-gray-600 leading-relaxed">
              O Apleide valoriza a privacidade de seus usuários e busca tratar dados pessoais em
              conformidade com a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). Como a
              plataforma é usada por crianças em fase de alfabetização, ou seja, por menores de idade,
              temos atenção redobrada: o cadastro e a gestão dessas contas devem ser feitos por
              professores ou responsáveis, que acompanham o uso da plataforma pelas crianças.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Quais dados coletamos</h2>
            <p className="text-gray-600 leading-relaxed">
              Coletamos apenas os dados necessários para o funcionamento do serviço educacional, como:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-gray-600 leading-relaxed">
              <li>Nome de identificação do usuário;</li>
              <li>Endereço de e-mail usado no cadastro e login;</li>
              <li>Progresso e desempenho nos jogos (pontuação e atividades concluídas).</li>
            </ul>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Finalidade e base legal</h2>
            <p className="text-gray-600 leading-relaxed">
              Utilizamos esses dados para criar e autenticar contas, registrar o progresso de
              aprendizagem, oferecer os jogos e aprimorar a plataforma. O tratamento se apoia nas bases
              legais previstas na LGPD, como o consentimento do responsável e o legítimo interesse de
              oferecer um serviço educacional. Não vendemos dados pessoais e não os utilizamos para
              publicidade.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Gestão por professores e responsáveis</h2>
            <p className="text-gray-600 leading-relaxed">
              As contas de crianças em alfabetização são criadas e administradas por professores ou
              responsáveis. Cabe a eles orientar o uso da plataforma e exercer, em nome das crianças,
              os direitos previstos na LGPD.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Direitos do titular</h2>
            <p className="text-gray-600 leading-relaxed">
              Você pode acessar e corrigir seus dados a qualquer momento na área de{' '}
              <a href="/perfil" className="text-brand-500 font-medium hover:underline">
                Perfil
              </a>
              , onde é possível atualizar nome, e-mail e senha. Também é possível solicitar a exclusão
              da conta e dos dados associados pela própria plataforma, usando a opção de exclusão de
              conta disponível no perfil. Caso precise de ajuda para exercer qualquer um desses
              direitos, entre em contato pelo e-mail do encarregado informado abaixo.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Segurança dos dados</h2>
            <p className="text-gray-600 leading-relaxed">
              Adotamos medidas técnicas para proteger as informações. O banco de dados utiliza Row
              Level Security (RLS) no Supabase, garantindo que cada usuário só acesse os dados aos
              quais tem permissão. Ainda assim, nenhum sistema é totalmente imune a riscos, por isso
              recomendamos que você mantenha suas credenciais em sigilo.
            </p>
          </section>

          <section className="rounded-2xl border-2 border-brand-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Encarregado e contato</h2>
            <p className="text-gray-600 leading-relaxed">
              Para dúvidas, solicitações ou para exercer seus direitos relacionados à proteção de
              dados, fale com nosso encarregado pelo e-mail nicolasalmeidafaria@gmail.com. Você também
              encontra outros canais na nossa{' '}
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
