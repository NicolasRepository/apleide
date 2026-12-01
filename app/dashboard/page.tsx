'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { fetchGames } from '@/lib/supabase/queries';
import type { GameRecord } from '@/lib/types';
import { DashboardClient } from './DashboardClient';

interface DashboardData {
  games: GameRecord[];
  songsCount: number;
  lotoWordsCount: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({ games: [], songsCount: 0, lotoWordsCount: 0 });
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        // O catálogo é carregado no cliente com a sessão autenticada do navegador.
        // As políticas de RLS do Supabase são "TO authenticated", então a leitura
        // precisa do token de sessão que vive no cliente (lib/supabase/client.ts).
        const [games, songsResult, lotoWordsResult] = await Promise.all([
          fetchGames(),
          supabase.from('songs').select('id', { count: 'exact', head: true }),
          supabase.from('lotoleitura_words').select('id', { count: 'exact', head: true }),
        ]);

        if (songsResult.error) throw songsResult.error;
        if (lotoWordsResult.error) throw lotoWordsResult.error;

        if (!active) return;
        setData({
          games,
          songsCount: songsResult.count ?? 0,
          lotoWordsCount: lotoWordsResult.count ?? 0,
        });
        setLoadError(false);
      } catch (error) {
        if (!active) return;
        console.error('Erro ao carregar o dashboard:', error);
        setLoadError(true);
      } finally {
        if (active) setDataLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardClient
      games={data.games}
      songsCount={data.songsCount}
      lotoWordsCount={data.lotoWordsCount}
      dataLoading={dataLoading}
      loadError={loadError}
    />
  );
}
