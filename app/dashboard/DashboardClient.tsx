'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Card } from '@/components/ui/card';
import { resolveIcon } from '@/lib/icon-map';
import { Skeleton } from '@/components/ui/skeleton';
import { GameCardGridSkeleton } from '@/components/ui/page-skeletons';
import type { GameRecord, GameType } from '@/lib/types';
import { isPending } from '@/lib/types';
import { Play, Sparkles, Music, ImageIcon, Search, Lock, Clock } from 'lucide-react';

// Decide qual contagem (se alguma) o card de um jogo deve exibir.
// Jogos de lotoleitura/memória usam imagens do banco; jogos baseados em
// músicas usam a contagem de músicas. A Forca não usa o banco, então não
// exibe contagem alguma.
function getCountBadge(gameType: GameType): 'image' | 'song' | null {
  if (gameType.startsWith('lotoleitura') || gameType === 'memoria_lotoleitura') {
    return 'image';
  }
  if (gameType === 'texto_lacunado' || gameType === 'texto_fatiado' || gameType === 'fatiado_lacunado') {
    return 'song';
  }
  return null;
}

interface DashboardClientProps {
  games: GameRecord[];
  songsCount: number;
  lotoWordsCount: number;
  dataLoading?: boolean;
  loadError?: boolean;
}

export function DashboardClient({ games, songsCount, lotoWordsCount, dataLoading = false, loadError = false }: DashboardClientProps) {
  const { profile, loading } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');

  // Visitantes (sem conta) podem navegar e abrir os jogos. Não há
  // redirecionamento para /login; o progresso simplesmente não é salvo.

  // Categorias disponíveis derivadas do catálogo carregado: 'Todas' + únicas.
  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(games.map((game) => game.category).filter((c): c is string => Boolean(c)))
    ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return ['Todas', ...unique];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((game) => {
      const matchesCategory = category === 'Todas' || game.category === category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        (game.description ?? '').toLowerCase().includes(q) ||
        (game.subject?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [games, query, category]);

  // Mostra o skeleton enquanto a sessão é resolvida ou enquanto o catálogo
  // ainda está sendo carregado (inclusive para visitantes sem conta).
  if (loading || dataLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
        <Navbar />
        <main id="conteudo" className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 md:px-6 md:py-12">
          <div className="mb-8">
            <Skeleton className="h-10 w-72 mb-3" />
            <Skeleton className="h-5 w-96" />
          </div>
          <div className="mb-8 max-w-md">
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <GameCardGridSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
      <Navbar />
      <main id="conteudo" className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 md:px-6 md:py-12">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            Olá, <span className="text-brand-500">{profile?.full_name?.split(' ')[0] ?? 'Aluno'}</span>!
          </h1>
          <p className="text-gray-500 mt-2">Escolha um jogo para começar a aprender brincando</p>
          {isPending(profile) && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 border-2 border-amber-200 px-4 py-3 text-sm text-amber-800">
              <Clock className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Sua conta de <span className="font-semibold">professor</span> está{' '}
                <span className="font-semibold">pendente</span> de aprovação. Confirmar o e-mail não libera os
                recursos de professor: eles permanecem bloqueados até um administrador liberar o seu acesso.
                Enquanto isso, você pode usar os jogos como qualquer usuário.
              </span>
            </div>
          )}
          {profile?.role === 'usuario_autorizado' && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-100 px-4 py-1.5 text-sm font-medium text-brand-700">
              <Sparkles className="h-4 w-4" />
              Conta Autorizada — você pode adicionar conteúdos customizados
            </div>
          )}
        </div>

        <div className="mb-8 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar jogo por nome ou disciplina..."
              className="w-full rounded-xl border-2 border-brand-200 pl-9 pr-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          {query && (
            <p className="text-xs text-gray-500 mt-2">
              {filteredGames.length} jogo{filteredGames.length !== 1 ? 's' : ''} encontrado{filteredGames.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {categories.length > 1 && (
          <div className="mb-8">
            <p className="text-sm font-medium text-gray-600 mb-2">Filtrar por categoria</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={active}
                    className={`rounded-full border-2 px-4 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-brand-200 bg-white text-brand-700 hover:border-brand-400 hover:bg-brand-50'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loadError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-50 text-brand-300 mb-4">
              <Lock className="h-10 w-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">Não foi possível carregar os jogos</h3>
            <p className="text-gray-500 max-w-sm">Tente novamente mais tarde.</p>
          </div>
        ) : filteredGames.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGames.map((game) => {
              const Icon = resolveIcon(game.subject?.icon);
              return (
                <Link key={game.slug} href={`/jogar/${game.slug}`}>
                  <Card className="group h-full border-2 border-brand-100 overflow-hidden transition-all hover:border-brand-300 hover:shadow-xl hover:shadow-brand-500/10 cursor-pointer">
                    <div className="relative h-32 flex items-center justify-center overflow-hidden" style={{ backgroundColor: game.subject?.color ?? '#FF6600' }}>
                      <Icon className="h-14 w-14 text-white/90 transition-transform group-hover:scale-110" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-bold text-gray-900 mb-1">{game.title}</h3>
                      <p className="text-sm text-gray-500 mb-4">{game.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-medium text-brand-600">
                          <Play className="h-4 w-4" /> Jogar agora
                        </span>
                        {(() => {
                          const badge = getCountBadge(game.game_type);
                          if (badge === 'image') {
                            return (
                              <span className="flex items-center gap-1 text-xs text-gray-400">
                                <ImageIcon className="h-3.5 w-3.5" /> {lotoWordsCount} {lotoWordsCount === 1 ? 'imagem' : 'imagens'}
                              </span>
                            );
                          }
                          if (badge === 'song') {
                            return (
                              <span className="flex items-center gap-1 text-xs text-gray-400">
                                <Music className="h-3.5 w-3.5" /> {songsCount} música{songsCount !== 1 ? 's' : ''}
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-50 text-brand-300 mb-4">
              <Lock className="h-10 w-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">Nenhum jogo encontrado</h3>
            <p className="text-gray-500 max-w-sm">Tente buscar por outro termo.</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
