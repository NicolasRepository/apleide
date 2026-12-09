'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { ScrollSpySidebar } from '@/components/site/ScrollSpySidebar';
import { Button } from '@/components/ui/button';
import { useGames } from '@/hooks/use-games';
import { Skeleton } from '@/components/ui/skeleton';
import { resolveIcon } from '@/lib/icon-map';
import {
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  Landmark,
  Sparkles,
  Play,
  Monitor,
  Eye,
  LayoutGrid,
  ArrowRight,
  Check,
} from 'lucide-react';

const subjectIcons: Record<string, typeof BookOpen> = {
  portugues: BookOpen,
  matematica: Calculator,
  ciencias: FlaskConical,
  historia: Landmark,
  geografia: Globe,
};

export default function HomePage() {
  const { user } = useAuth();
  const { games: featuredGames, loading: gamesLoading } = useGames();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <ScrollSpySidebar
        sections={[
          { id: 'inicio', label: 'Início' },
          { id: 'recursos', label: 'Recursos' },
          { id: 'como-funciona', label: 'Como Funciona' },
          { id: 'comece', label: 'Comece Agora' },
        ]}
      />
      
      {/* Hero Section */}
      <section id="inicio" className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
        {/* Subtle layered accents: dotted grid + soft radial glow + light floating emojis */}
        <div className="pointer-events-none absolute inset-0 bg-brand-grid opacity-60" />
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-100/60 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]">
          <div className="absolute top-10 left-10 text-9xl animate-float">📚</div>
          <div className="absolute top-20 right-20 text-8xl animate-float" style={{ animationDelay: '1s' }}>🎮</div>
          <div className="absolute bottom-10 left-1/4 text-7xl animate-float" style={{ animationDelay: '2s' }}>✏️</div>
          <div className="absolute bottom-20 right-1/3 text-7xl animate-float" style={{ animationDelay: '0.5s' }}>🧩</div>
        </div>

        <div id="conteudo" className="relative mx-auto max-w-7xl px-4 py-16 md:py-24 md:px-6">
          <div className="grid md:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="space-y-6 animate-fade-in">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-100/70 px-4 py-1.5 text-sm font-medium text-brand-700 backdrop-blur-sm">
                <Sparkles className="h-4 w-4" />
                Aprender brincando
              </div>
              <h1 className="text-balance text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight text-gray-900">
                Jogos educacionais para{' '}
                <span className="text-brand-500">Ensino Infantil</span>{' '}
                e{' '}
                <span className="text-brand-500">Ensino Fundamental</span>
              </h1>
              <p className="text-lg leading-relaxed text-gray-600 max-w-lg">
                Apleide é uma plataforma de jogos educacionais que torna o aprendizado
                divertido. Pensado para professores e alunos, com acessibilidade para lousas interativas.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href={user ? '/dashboard' : '/cadastro'}>
                  <Button size="lg" className="rounded-full bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/30 transition-transform active:scale-[0.97]">
                    {user ? 'Ir para os Jogos' : 'Começar Agora'}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/sobre">
                  <Button size="lg" variant="outline" className="rounded-full border-brand-200 text-brand-600 hover:bg-brand-50 transition-transform active:scale-[0.97]">
                    Saber Mais
                  </Button>
                </Link>
              </div>
            </div>

            {/* Hero card */}
            <div className="relative animate-pop-in">
              <div className="rounded-3xl bg-gradient-to-br from-brand-400 via-brand-500 to-brand-600 p-[1.5px] shadow-2xl shadow-brand-500/25">
                <div className="rounded-[calc(1.5rem-1.5px)] bg-white p-6 md:p-8 card-soft">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-gray-900">Jogos em Destaque</h3>
                    <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
                      {gamesLoading ? '…' : `${featuredGames.slice(0, 3).length} jogos`}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {gamesLoading
                      ? Array.from({ length: 3 }).map((_, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-3 rounded-xl border border-brand-100 p-3"
                          >
                            <Skeleton className="h-10 w-10 rounded-lg" />
                            <div className="flex-1">
                              <Skeleton className="h-4 w-3/4 mb-2" />
                              <Skeleton className="h-3 w-5/6" />
                            </div>
                            <Skeleton className="h-5 w-5 rounded" />
                          </div>
                        ))
                      : featuredGames.slice(0, 3).map((game) => {
                          const Icon = resolveIcon(game.subject?.icon);
                          return (
                            <div
                              key={game.slug}
                              className="group flex items-center gap-3 rounded-xl border border-brand-100 p-3 transition-all hover:border-brand-300 hover:bg-brand-50 hover:shadow-sm hover:shadow-brand-500/10"
                            >
                              <div
                                className="flex h-10 w-10 items-center justify-center rounded-lg text-white shadow-sm"
                                style={{ backgroundColor: game.subject?.color ?? '#FF6600' }}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-gray-900">{game.title}</p>
                                <p className="text-xs text-gray-500">{game.description}</p>
                              </div>
                              <Play className="h-5 w-5 text-brand-400 transition-transform group-hover:translate-x-0.5" />
                            </div>
                          );
                        })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="recursos" className="py-16 md:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900">
              Recursos que fazem a diferença
            </h2>
            <p className="text-gray-500 mt-3 max-w-2xl mx-auto">
              Pensado para o ambiente escolar, com foco em acessibilidade e aprendizado
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="group rounded-2xl border border-brand-100 bg-white p-6 card-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 mb-4 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                <Monitor className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Modo Lousa Interativa</h3>
              <p className="text-gray-500 leading-relaxed">
                Layout otimizado para lousas interativas, com elementos fixos na parte inferior
                para facilitar o alcance físico das crianças.
              </p>
            </div>

            <div className="group rounded-2xl border border-brand-100 bg-white p-6 card-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 mb-4 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                <Eye className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Alto Contraste</h3>
              <p className="text-gray-500 leading-relaxed">
                Modo visual em preto e branco para máxima legibilidade, ideal para alunos com
                dificuldades visuais.
              </p>
            </div>

            <div className="group rounded-2xl border border-brand-100 bg-white p-6 card-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 mb-4 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                <LayoutGrid className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Arquitetura Modular</h3>
              <p className="text-gray-500 leading-relaxed">
                Novos conteúdos, como músicas e imagens, podem ser adicionados facilmente pelos docentes cadastrados, criando um ambiente onde a comunidade se ajuda.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="como-funciona" className="py-16 md:py-24 bg-gradient-to-b from-brand-50 to-brand-100/40">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900">
              Como funciona
            </h2>
            <p className="text-gray-500 mt-3">Três passos simples para começar</p>
          </div>

          <div className="relative grid md:grid-cols-3 gap-8">
            {/* Connector line behind the step badges (desktop only) */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-8 left-[16.666%] right-[16.666%] h-0.5 bg-gradient-to-r from-brand-200 via-brand-300 to-brand-200"
            />
            {[
              { step: '1', title: 'Crie sua conta', desc: 'Cadastre-se como professor ou aluno em segundos' },
              { step: '2', title: 'Escolha um jogo', desc: 'Filtre por disciplina e ano escolar' },
              { step: '3', title: 'Jogue e aprenda', desc: 'Acompanhe o progresso e a pontuação' },
            ].map((item) => (
              <div key={item.step} className="relative text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 text-white text-2xl font-bold shadow-lg shadow-brand-500/30 ring-4 ring-white mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="comece" className="py-16 md:py-24 bg-white">
        <div className="mx-auto max-w-4xl px-4 md:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-500 to-brand-600 p-8 md:p-14 text-center shadow-2xl shadow-brand-500/25">
            {/* Soft radial highlights inside the panel */}
            <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-brand-700/30 blur-2xl" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-4">
                Pronto para aprender brincando?
              </h2>
              <p className="text-brand-50 mb-8 max-w-2xl mx-auto leading-relaxed">
                Junte-se à Apleide e descubra uma nova forma de aprender.
                Cadastro gratuito, sem complicação.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href={user ? '/dashboard' : '/cadastro'}>
                  <Button size="lg" className="rounded-full bg-white text-brand-600 hover:bg-brand-50 shadow-lg shadow-brand-900/10 transition-transform active:scale-[0.97]">
                    {user ? 'Explorar Jogos' : 'Criar Conta Grátis'}
                  </Button>
                </Link>
              {!user && (
                <Link href="/login">
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full bg-transparent border-white/70 text-white hover:bg-white/10 hover:text-white transition-transform active:scale-[0.97]"
                  >
                    Já tenho conta
                  </Button>
                </Link>
              )}
              </div>
              <div className="flex flex-wrap justify-center gap-6 mt-8 text-white/90 text-sm">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4" /> Grátis
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4" /> Acessível
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4" /> Para professores e alunos
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
