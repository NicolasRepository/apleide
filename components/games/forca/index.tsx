'use client';

import { useState } from 'react';
import type { GameProps } from '@/lib/types';
import { GameShell } from '@/components/GameUI';
import { ForcaSetupScreen } from './ForcaSetupScreen';
import { ForcaContent } from './ForcaContent';
import type { ForcaRound } from './types';

export function Forca({ game, onScore, onComplete, onExit }: GameProps) {
  const [round, setRound] = useState<ForcaRound | null>(null);

  if (!round) {
    return (
      <ForcaSetupScreen
        onStart={({ answer, mode, entries }) =>
          setRound({ answer, mode, entries, drawCount: 0 })
        }
        onExit={onExit}
      />
    );
  }

  // Sorteia uma nova palavra da mesma lista do professor (tenta não repetir a
  // atual quando há mais de uma opção).
  const drawNewWord = () => {
    const { entries, answer } = round;
    if (!entries.length) return;
    const options = entries.length > 1 ? entries.filter((e) => e !== answer) : entries;
    const nextAnswer = options[Math.floor(Math.random() * options.length)];
    setRound((prev) =>
      prev ? { ...prev, answer: nextAnswer, drawCount: prev.drawCount + 1 } : prev
    );
  };

  // Recomeça a MESMA palavra do zero (vidas cheias). Remonta o ForcaContent
  // apenas bumpando o contador de sorteios, mantendo a resposta.
  const replaySameWord = () => {
    setRound((prev) => (prev ? { ...prev, drawCount: prev.drawCount + 1 } : prev));
  };

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Novas palavras', onClick: () => setRound(null) }}
      replayNewAction={{ label: 'Nova palavra sorteada', onReplayNew: drawNewWord }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, setScore, complete }) => (
        <ForcaContent
          key={`${round.answer}-${round.drawCount}`}
          answer={round.answer}
          mode={round.mode}
          isHighContrast={isHighContrast}
          isFixedFooter={isFixedFooter}
          isLousa={isLousa}
          addScore={addScore}
          complete={complete}
          onRestart={() => setRound(null)}
          onReplaySame={() => { setScore(0); replaySameWord(); }}
          onReplayNew={() => { setScore(0); drawNewWord(); }}
          onExit={onExit}
        />
      )}
    </GameShell>
  );
}
