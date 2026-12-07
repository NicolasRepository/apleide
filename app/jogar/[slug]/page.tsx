'use client';

import { useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase/client';
import { useGameBySlug } from '@/hooks/use-games';
import { getGameComponent } from '@/lib/game-registry';
import { GameLoadingSkeleton } from '@/components/ui/page-skeletons';

export default function PlayGamePage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  const { user, loading: authLoading } = useAuth();
  const { game, loading: gameLoading } = useGameBySlug(slug);

  const handleScore = useCallback((_score: number) => {
    // Poderia atualizar um placar em tempo real aqui, se necessário
  }, []);

  const handleComplete = useCallback(
    async (finalScore: number) => {
      if (!user) return;
      try {
        // A rota /api/progress autentica pelo Bearer token da sessão atual
        // (mesmo padrão de /api/dashboard). Sem este header o backend devolve
        // 401 e o progresso não é salvo.
        const {
          data: { session },
        } = await supabase.auth.getSession();

        await fetch('/api/progress', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token ?? ''}`,
          },
          body: JSON.stringify({ gameSlug: slug, score: finalScore, completed: true }),
        });
      } catch (err) {
        console.error('Erro ao salvar progresso:', err);
      }
    },
    [user, slug]
  );

  const handleExit = useCallback(() => {
    router.push('/dashboard');
  }, [router]);

  if (authLoading || gameLoading) {
    return <GameLoadingSkeleton />;
  }

  // Visitantes (sem conta) podem jogar normalmente. O progresso/pontuação
  // não é salvo para visitantes (handleComplete acima já retorna cedo quando !user).

  if (!game) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Jogo não encontrado</h1>
        <p className="text-gray-500">O jogo &quot;{slug}&quot; não existe ou não está disponível.</p>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-6 py-3 rounded-xl bg-brand-500 text-white font-semibold hover:bg-brand-600 transition-colors"
        >
          Voltar para o Dashboard
        </button>
      </div>
    );
  }

  const GameComponent = getGameComponent(game.game_type);

  if (!GameComponent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Tipo de jogo não suportado</h1>
        <p className="text-gray-500">O tipo &quot;{game.game_type}&quot; ainda não tem um componente registrado.</p>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-6 py-3 rounded-xl bg-brand-500 text-white font-semibold hover:bg-brand-600 transition-colors"
        >
          Voltar para o Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <GameComponent
        game={game}
        onScore={handleScore}
        onComplete={handleComplete}
        onExit={handleExit}
      />
    </div>
  );
}
