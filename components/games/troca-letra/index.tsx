'use client';

import { useState } from 'react';
import type { GameProps, TrocaLetraCadeia, TrocaLetraVizinhancas } from '@/lib/types';
import { GameShell } from '@/components/GameUI';
import { TrocaLetraSelectScreen } from './TrocaLetraSelectScreen';
import { TrocaLetraContent } from './TrocaLetraContent';

interface Round {
  cadeia: TrocaLetraCadeia;
  pool: TrocaLetraCadeia[];
  vizinhancas: TrocaLetraVizinhancas;
  drawCount: number;
}

export function TrocaLetra({ game, onScore, onComplete, onExit }: GameProps) {
  const [round, setRound] = useState<Round | null>(null);

  if (!round) {
    return (
      <TrocaLetraSelectScreen
        onSelect={(cadeia, pool, vizinhancas) =>
          setRound({ cadeia, pool, vizinhancas, drawCount: 0 })
        }
        onExit={onExit}
      />
    );
  }

  // Sorteia outra palavra inicial da mesma lista; tenta não repetir a atual.
  const drawNew = () => {
    setRound((prev) => {
      if (!prev) return prev;
      const { pool, cadeia } = prev;
      if (!pool.length) return prev;
      const options = pool.length > 1 ? pool.filter((c) => c.id !== cadeia.id) : pool;
      const next = options[Math.floor(Math.random() * options.length)];
      return { ...prev, cadeia: next, drawCount: prev.drawCount + 1 };
    });
  };

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Escolher outra palavra', onClick: () => setRound(null) }}
      replayNewAction={{ label: 'Sortear outra palavra', onReplayNew: drawNew }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, complete }) => (
        <TrocaLetraContent
          key={`${round.cadeia.id}-${round.drawCount}`}
          palavraInicial={round.cadeia.palavra_inicial}
          tamanhoAlvo={round.cadeia.tamanho_alvo}
          vizinhancas={round.vizinhancas}
          isHighContrast={isHighContrast}
          isFixedFooter={isFixedFooter}
          isLousa={isLousa}
          addScore={addScore}
          complete={complete}
        />
      )}
    </GameShell>
  );
}
