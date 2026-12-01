'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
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
        // A leitura do catálogo acontece no backend (/api/dashboard). O cliente
        // apenas envia o token da sessão autenticada no header Authorization;
        // a rota usa esse token para que as políticas de RLS "TO authenticated"
        // sejam respeitadas nas SELECTs executadas no servidor.
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const res = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${session?.access_token ?? ''}` },
        });

        if (!res.ok) throw new Error(`Falha ao carregar o dashboard: ${res.status}`);

        const payload = (await res.json()) as DashboardData;

        if (!active) return;
        setData({
          games: payload.games ?? [],
          songsCount: payload.songsCount ?? 0,
          lotoWordsCount: payload.lotoWordsCount ?? 0,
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
