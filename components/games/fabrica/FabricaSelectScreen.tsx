'use client';

import { useMemo, useState } from 'react';
import { useFabricaMontes } from '@/hooks/use-games';
import type { FabricaMonte } from '@/lib/types';
import { GameButton } from '@/components/GameUI';
import { ImageGridSkeleton } from '@/components/ui/page-skeletons';
import { Search } from 'lucide-react';

interface Props {
  // Entrega o monte escolhido e a lista completa, para o wrapper poder
  // sortear outro monte depois sem refazer o fetch.
  onSelect: (monte: FabricaMonte, pool: FabricaMonte[]) => void;
  onExit?: () => void;
}

export function FabricaSelectScreen({ onSelect, onExit }: Props) {
  const { montes, loading } = useFabricaMontes();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return montes;
    return montes.filter(
      (m) => m.letras.toLowerCase().includes(q) || (m.rotulo ?? '').toLowerCase().includes(q)
    );
  }, [montes, query]);

  const handleRandom = () => {
    const pool = filtered.length ? filtered : montes;
    if (!pool.length) return;
    onSelect(pool[Math.floor(Math.random() * pool.length)], montes);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-6 bg-gradient-to-b from-brand-50 to-white relative">
      {onExit && (
        <button
          onClick={onExit}
          className="absolute top-4 left-4 p-2 rounded-lg text-brand-600 hover:bg-brand-50"
          aria-label="Voltar"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      )}

      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">Fábrica de Palavras</h1>
        <span className="rounded-xl bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
          Beta · em desenvolvimento
        </span>
      </div>
      <p className="text-base text-gray-600 text-center max-w-xl">
        Escolha um monte de letras e descubra quantas palavras a turma consegue montar!
      </p>

      <GameButton variant="primary" size="xl" onClick={handleRandom} disabled={loading || !montes.length}>
        🎲 Sortear Monte
      </GameButton>

      <div className="w-full max-w-2xl">
        <p className="text-sm font-semibold text-gray-600 mb-3 text-center">ou escolha um monte</p>

        <div className="relative mb-3 max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por letras..."
            className="w-full rounded-xl border-2 border-brand-200 pl-9 pr-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>

        {loading ? (
          <ImageGridSkeleton />
        ) : filtered.length === 0 ? (
          <p className="text-center text-gray-400">
            {montes.length === 0 ? 'Nenhum monte cadastrado ainda.' : 'Nenhum monte encontrado.'}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto p-1">
            {filtered.map((m) => (
              <button
                key={m.id}
                onClick={() => onSelect(m, montes)}
                className="flex flex-col items-center gap-2 rounded-xl border-2 border-brand-200 bg-white p-3 hover:border-brand-400 transition-colors"
              >
                <span className="text-lg font-bold uppercase tracking-widest text-brand-700 break-all">
                  {m.letras}
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  {m.palavras.length} palavra{m.palavras.length === 1 ? '' : 's'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
