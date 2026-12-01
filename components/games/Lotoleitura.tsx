'use client';

import { useMemo, useRef, useState } from 'react';
import type { GameProps, LotoleituraWord } from '@/lib/types';
import { GameShell, GameTextBox, GameFooterBar, VirtualKeyboard } from '@/components/GameUI';
import { LotoleituraSelectScreen } from './LotoleituraSelectScreen';
import { useImagePreload } from '@/hooks/use-image-preload';
import { GameImagesLoading } from '@/components/ui/page-skeletons';
import { maskWord, stripAccents } from '@/lib/game-utils';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';

type LotoMode = 'lotoleitura_vogais' | 'lotoleitura_consoantes' | 'lotoleitura_completa';

export function Lotoleitura({ game, onScore, onComplete, onExit }: GameProps) {
  const mode = game.game_type as LotoMode;
  const [word, setWord] = useState<LotoleituraWord | null>(null);
  const [pool, setPool] = useState<LotoleituraWord[]>([]);

  if (!word) {
    return (
      <LotoleituraSelectScreen
        onSelect={(w, words) => {
          setPool(words);
          setWord(w);
        }}
        onExit={onExit}
      />
    );
  }

  // Sorteia uma nova imagem da mesma lista; tenta evitar repetir a atual.
  const drawNewWord = () => {
    if (!pool.length) return;
    const options = pool.length > 1 ? pool.filter((w) => w.id !== word.id) : pool;
    setWord(options[Math.floor(Math.random() * options.length)]);
  };

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Escolher Outra Imagem', onClick: () => setWord(null) }}
      replayNewAction={{ label: 'Sortear outra imagem', onReplayNew: drawNewWord }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, complete }) => (
        <LotoleituraContent
          word={word}
          mode={mode}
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

function LotoleituraContent({
  word,
  mode,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
}: {
  word: LotoleituraWord;
  mode: LotoMode;
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
}) {
  const [typed, setTyped] = useState<string[]>([]);
  const [shakeIndex, setShakeIndex] = useState<number | null>(null);
  const scoreRef = useRef(0);

  // Pré-carrega a imagem da palavra atual antes de pintar, para que ela não
  // apareça carregando (relevante no "Sortear outra imagem", que pode trazer
  // uma imagem ainda não vista).
  const imageUrls = useMemo(() => [word.image_url], [word.image_url]);
  const { ready } = useImagePreload(imageUrls);

  const mask = useMemo(() => maskWord(word.word, mode), [word, mode]);
  const blankIndexes = useMemo(
    () => mask.map((m, i) => (m.hidden ? i : -1)).filter((i) => i !== -1),
    [mask]
  );

  const handlePress = (letter: string) => {
    if (typed.length >= blankIndexes.length) return;
    const targetIndex = blankIndexes[typed.length];
    const expected = word.word[targetIndex];

    // compara ignorando acento (teclado não tem vogais acentuadas),
    // mas guarda o caractere original da palavra para exibir corretamente
    if (stripAccents(letter).toLowerCase() !== stripAccents(expected).toLowerCase()) {
      playSound('wrong');
      setShakeIndex(targetIndex);
      setTimeout(() => setShakeIndex(null), 400);
      return;
    }

    playSound('correct');
    scoreRef.current += 2;
    addScore(2);
    const nextTyped = [...typed, expected];
    setTyped(nextTyped);

    if (nextTyped.length === blankIndexes.length) {
      setTimeout(() => complete(scoreRef.current), 600);
    }
  };

  const handleBackspace = () => setTyped((prev) => prev.slice(0, -1));

  // Caixa quadrada com centralização em ambos os eixos. Sobrescreve o padding
  // grande do size='lg' (p-6) do GameTextBox, que desalinhava o glifo único,
  // especialmente no modo lousa em telas largas. Dimensões maiores na lousa.
  const boxClass = cn(
    'inline-flex items-center justify-center !p-0 leading-none',
    isLousa ? 'h-16 w-16 md:h-20 md:w-20' : 'h-12 w-12 md:h-14 md:w-14'
  );

  // Enquanto a imagem não estiver decodificada, mantém a tela de carregamento.
  if (!ready) {
    return <GameImagesLoading />;
  }

  return (
    <div className={cn('flex flex-col items-center gap-8 p-4 md:p-8', isFixedFooter && 'pb-40 md:pb-48')}>
      <img
        src={word.image_url}
        alt={word.word}
        className={cn(
          'rounded-2xl object-contain shadow-lg bg-white',
          isLousa ? 'h-64 md:h-80' : 'h-48 md:h-64'
        )}
      />

      <div className="flex flex-wrap justify-center gap-2">
        {mask.map((m, i) => {
          if (!m.hidden) {
            return (
              <GameTextBox
                key={i}
                highContrast={isHighContrast}
                size={isLousa ? 'lg' : 'md'}
                className={boxClass}
              >
                {m.char.toUpperCase()}
              </GameTextBox>
            );
          }
          const blankPos = blankIndexes.indexOf(i);
          const letter = typed[blankPos];
          return (
            <GameTextBox
              key={i}
              highContrast={isHighContrast}
              size={isLousa ? 'lg' : 'md'}
              variant={letter ? 'success' : 'highlight'}
              className={cn(boxClass, shakeIndex === i && 'animate-bounce')}
            >
              {letter ? letter.toUpperCase() : ''}
            </GameTextBox>
          );
        })}
      </div>

      <GameFooterBar isFixedFooter={isFixedFooter} isHighContrast={isHighContrast}>
        <VirtualKeyboard
          onPress={handlePress}
          onBackspace={handleBackspace}
          isHighContrast={isHighContrast}
          isLousa={isLousa}
        />
      </GameFooterBar>
    </div>
  );
}
