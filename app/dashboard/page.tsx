import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { GameRecord } from '@/lib/types';
import { DashboardClient } from './DashboardClient';

// Dados do catálogo dependem do cookie de sessão (sb-access-token) e das
// políticas de RLS do Supabase, então a rota não pode ser cacheada estaticamente.
export const dynamic = 'force-dynamic';

interface DashboardData {
  games: GameRecord[];
  songsCount: number;
  lotoWordsCount: number;
  loadError: boolean;
}

async function loadDashboardData(): Promise<DashboardData> {
  try {
    const supabase = await createSupabaseServerClient();

    const [gamesResult, songsResult, lotoWordsResult] = await Promise.all([
      supabase.from('games').select('*, subject:subjects(*)').order('created_at'),
      supabase.from('songs').select('id', { count: 'exact', head: true }),
      supabase.from('lotoleitura_words').select('id', { count: 'exact', head: true }),
    ]);

    if (gamesResult.error) throw gamesResult.error;

    return {
      games: (gamesResult.data ?? []) as GameRecord[],
      songsCount: songsResult.count ?? 0,
      lotoWordsCount: lotoWordsResult.count ?? 0,
      loadError: false,
    };
  } catch {
    return { games: [], songsCount: 0, lotoWordsCount: 0, loadError: true };
  }
}

export default async function DashboardPage() {
  const { games, songsCount, lotoWordsCount, loadError } = await loadDashboardData();

  return (
    <DashboardClient
      games={games}
      songsCount={songsCount}
      lotoWordsCount={lotoWordsCount}
      loadError={loadError}
    />
  );
}
