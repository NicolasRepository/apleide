'use client';

import { useMemo, useRef, useState } from 'react';
import type { GameProps, LotoleituraWord } from '@/lib/types';
import { GameShell } from '@/components/GameUI';
import { MemoriaLotoleituraSelectScreen, type MemoriaCount } from './MemoriaLotoleituraSelectScreen';
import { useLotoleituraWords } from '@/hooks/use-games';
import { shuffle } from '@/lib/game-utils';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';

type CardKind = 'image' | 'name';

interface MemoryCard {
  id: string; // id único da carta
  wordId: string; // chave do par
  kind: CardKind;
  word: LotoleituraWord;
}

const POINTS_PER_PAIR = 10;

export function MemoriaLotoleitura({ game, onScore, onComplete, onExit }: GameProps) {
  const [count, setCount] = useState<MemoriaCount | null>(null);

  if (count === null) {
    return <MemoriaLotoleituraSelectScreen onSelect={setCount} onExit={onExit} />;
  }

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Jogar Novamente', onClick: () => setCount(null) }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, complete }) => (
        <MemoriaContent
          count={count}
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

function buildDeck(words: LotoleituraWord[], count: number): MemoryCard[] {
  const chosen = words.slice(0, count);
  const cards: MemoryCard[] = [];
  for (const word of chosen) {
    cards.push({ id: `${word.id}-image`, wordId: word.id, kind: 'image', word });
    cards.push({ id: `${word.id}-name`, wordId: word.id, kind: 'name', word });
  }
  return shuffle(cards);
}

function MemoriaContent({
  count,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
}: {
  count: MemoriaCount;
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
}) {
  const { words, loading } = useLotoleituraWords();

  // Monta o baralho uma única vez por partida (após os dados chegarem).
  // A lista de words já vem embaralhada do hook; slice garante o recorte.
  const deck = useMemo(() => (loading ? [] : buildDeck(words, count)), [loading, words, count]);
  const actualPairs = useMemo(() => Math.min(words.length, count), [words.length, count]);

  const [flipped, setFlipped] = useState<string[]>([]); // ids das cartas viradas (máx 2)
  const [matched, setMatched] = useState<Set<string>>(new Set()); // wordIds já casados
  const [locked, setLocked] = useState(false); // bloqueia cliques durante a volta do par errado
  const scoreRef = useRef(0);

  const handleFlip = (card: MemoryCard) => {
    if (loading || locked) return;
    if (matched.has(card.wordId)) return;
    if (flipped.includes(card.id)) return;
    if (flipped.length === 2) return;

    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);

    if (nextFlipped.length !== 2) return;

    const [firstId, secondId] = nextFlipped;
    const first = deck.find((c) => c.id === firstId)!;
    const second = deck.find((c) => c.id === secondId)!;

    const isMatch =
      first.wordId === second.wordId && first.kind !== second.kind;

    if (isMatch) {
      playSound('correct');
      scoreRef.current += POINTS_PER_PAIR;
      addScore(POINTS_PER_PAIR);
      const nextMatched = new Set(matched);
      nextMatched.add(first.wordId);
      setMatched(nextMatched);
      setFlipped([]);

      if (nextMatched.size === actualPairs) {
        setTimeout(() => complete(scoreRef.current), 600);
      }
    } else {
      playSound('wrong');
      setLocked(true);
      setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 700);
    }
  };

  const gridColsClass = cn(
    'grid gap-3 justify-center',
    count === 5
      ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5'
      : count === 10
      ? 'grid-cols-4 sm:grid-cols-5 md:grid-cols-5 lg:grid-cols-8'
      : 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10'
  );

  const cardSizeClass = isLousa ? 'h-28 w-28 md:h-32 md:w-32' : 'h-20 w-20 md:h-24 md:w-24';

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-8">
        <p className="text-gray-500">Carregando cartas...</p>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center gap-6 p-4 md:p-8', isFixedFooter && 'pb-40 md:pb-48')}>
      {actualPairs < count && (
        <p className="text-center text-sm text-gray-500">
          Há apenas {words.length} {words.length === 1 ? 'imagem cadastrada' : 'imagens cadastradas'}. Jogando com {actualPairs} {actualPairs === 1 ? 'par' : 'pares'}.
        </p>
      )}

      <div className={gridColsClass}>
        {deck.map((card) => {
          const isMatched = matched.has(card.wordId);
          const isFaceUp = isMatched || flipped.includes(card.id);

          return (
            <button
              key={card.id}
              onClick={() => handleFlip(card)}
              disabled={loading || isMatched}
              aria-label={isFaceUp ? (card.kind === 'name' ? card.word.word : `Imagem de ${card.word.word}`) : 'Carta virada'}
              className={cn(
                'flex items-center justify-center rounded-2xl border-2 p-1 transition-all duration-200 shadow-sm',
                cardSizeClass,
                isFaceUp
                  ? isHighContrast
                    ? 'border-black bg-white'
                    : isMatched
                    ? 'border-green-400 bg-green-50'
                    : 'border-brand-400 bg-white'
                  : isHighContrast
                  ? 'border-black bg-black text-white hover:bg-gray-800'
                  : 'border-brand-300 bg-brand-500 text-white hover:bg-brand-600'
              )}
            >
              {isFaceUp ? (
                card.kind === 'image' ? (
                  <img
                    src={card.word.image_url}
                    alt={card.word.word}
                    className="h-full w-full object-contain rounded-lg"
                  />
                ) : (
                  <span className="text-center text-sm md:text-base font-bold text-gray-800 capitalize break-words px-1">
                    {card.word.word}
                  </span>
                )
              ) : (
                <span className="text-3xl md:text-4xl font-bold select-none">?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
