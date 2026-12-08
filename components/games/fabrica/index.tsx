'use client';

import { useState } from 'react';
import type { GameProps, FabricaMonte } from '@/lib/types';
import { GameShell } from '@/components/GameUI';
import { FabricaSelectScreen } from './FabricaSelectScreen';
import { FabricaContent } from './FabricaContent';

export function FabricaPalavras({ game, onScore, onComplete, onExit }: GameProps) {
  const [monte, setMonte] = useState<FabricaMonte | null>(null);
  const [pool, setPool] = useState<FabricaMonte[]>([]);
  // Contador de sorteios: compõe a key do conteúdo para remontar (zerar
  // bandeja/mural) mesmo quando o monte sorteado é o mesmo de antes.
  const [drawCount, setDrawCount] = useState(0);

  if (!monte) {
    return (
      <FabricaSelectScreen
        onSelect={(m, all) => {
          setPool(all);
          setMonte(m);
        }}
        onExit={onExit}
      />
    );
  }

  // Sorteia outro monte da mesma lista; tenta não repetir o atual.
  const drawNewMonte = () => {
    if (!pool.length) return;
    const options = pool.length > 1 ? pool.filter((m) => m.id !== monte.id) : pool;
    setMonte(options[Math.floor(Math.random() * options.length)]);
    setDrawCount((c) => c + 1);
  };

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Escolher outro monte', onClick: () => setMonte(null) }}
      replayNewAction={{ label: 'Sortear outro monte', onReplayNew: drawNewMonte }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, complete }) => (
        <FabricaContent
          key={`${monte.id}-${drawCount}`}
          monte={monte}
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
