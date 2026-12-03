'use client';

import { useMemo, useRef, useState } from 'react';
import { GameTextBox, GameFooterBar, VirtualKeyboard } from '@/components/GameUI';
import { isLetter, stripAccents } from '@/lib/game-utils';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';
import { Heart } from 'lucide-react';
import { MAX_LIVES, type ForcaMode } from './types';
import { ForcaGameOver } from './ForcaGameOver';

export function ForcaContent({
  answer,
  mode,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
  onRestart,
  onReplaySame,
  onReplayNew,
  onExit,
}: {
  answer: string;
  mode: ForcaMode;
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
  onRestart: () => void;
  onReplaySame: () => void;
  onReplayNew: () => void;
  onExit?: () => void;
}) {
  const chars = useMemo(() => answer.split(''), [answer]);
  const letterIndexes = useMemo(
    () => chars.map((c, i) => (isLetter(c) ? i : -1)).filter((i) => i !== -1),
    [chars]
  );

  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [lives, setLives] = useState(MAX_LIVES);
  const [ended, setEnded] = useState(false);
  // Marca uma derrota (vidas esgotadas). Mantém o fim de jogo na própria tela
  // do jogo para o aluno ler a resposta, em vez de cair na tela de vitória.
  const [lost, setLost] = useState(false);
  const scoreRef = useRef(0);

  // Chaves já reveladas (sem acento, minúsculas), para exibir cada posição.
  const revealed = (char: string) =>
    guessed.has(stripAccents(char).toLowerCase());

  const allRevealed = letterIndexes.every((i) => revealed(chars[i]));
  // No fim de jogo (vitória, derrota ou palavra inteira revelada) a resposta
  // fica totalmente à mostra.
  const isOver = ended || allRevealed || lost;

  const handlePress = (letter: string) => {
    if (isOver) return;

    const key = stripAccents(letter).toLowerCase();
    if (guessed.has(key)) return;

    const nextGuessed = new Set(guessed);
    nextGuessed.add(key);
    setGuessed(nextGuessed);

    const matches = letterIndexes.filter(
      (i) => stripAccents(chars[i]).toLowerCase() === key
    );

    if (matches.length > 0) {
      playSound('correct');
      const points = matches.length * 2;
      scoreRef.current += points;
      addScore(points);

      const wonNow = letterIndexes.every((i) =>
        nextGuessed.has(stripAccents(chars[i]).toLowerCase())
      );
      if (wonNow) {
        // Vitória: encerra pela tela comemorativa do GameShell.
        setEnded(true);
        setTimeout(() => complete(scoreRef.current), 600);
      }
      return;
    }

    // Letra errada
    playSound('wrong');
    if (mode === 'normal') {
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        // Derrota: fim de jogo sem comemoração. A tela de game over segura a
        // resposta à vista até o aluno escolher recomeçar ou sair.
        setLost(true);
      }
    }
  };

  if (lost) {
    return (
      <ForcaGameOver
        answer={answer}
        isHighContrast={isHighContrast}
        onReplaySame={onReplaySame}
        onReplayNew={onReplayNew}
        onRestart={onRestart}
        onExit={onExit}
      />
    );
  }

  const boxClass = cn(
    'inline-flex items-center justify-center !p-0 leading-none uppercase',
    isLousa ? 'h-16 w-16 md:h-20 md:w-20' : 'h-12 w-12 md:h-14 md:w-14'
  );

  const heartSize = isLousa ? 32 : 24;

  return (
    <div className={cn('flex flex-col items-center gap-8 p-4 md:p-8', isFixedFooter && 'pb-40 md:pb-48')}>
      <div className="w-full flex justify-end items-center min-h-[40px]">
        {mode === 'infinito' ? (
          <div
            className={cn(
              'flex items-center gap-2 font-bold',
              isHighContrast ? 'text-black' : 'text-brand-600'
            )}
          >
            <span className="text-2xl md:text-3xl leading-none">∞</span>
            <span className="text-sm md:text-base">Modo infinito</span>
          </div>
        ) : (
          <div className="flex items-center gap-1" aria-label={`${lives} de ${MAX_LIVES} vidas`}>
            {Array.from({ length: MAX_LIVES }).map((_, i) => {
              const alive = i < lives;
              return (
                <Heart
                  key={i}
                  size={heartSize}
                  className={cn(
                    alive
                      ? isHighContrast
                        ? 'text-black fill-black'
                        : 'text-red-500 fill-red-500'
                      : isHighContrast
                        ? 'text-gray-400'
                        : 'text-gray-300'
                  )}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-y-3 gap-x-4">
        {chars.map((char, i) => {
          // Palavras separadas por espaço: quebra visual entre palavras.
          if (char === ' ') {
            return <div key={i} className="w-4 md:w-6" aria-hidden="true" />;
          }

          if (!isLetter(char)) {
            // Pontuação e outros separadores aparecem sempre.
            return (
              <GameTextBox
                key={i}
                highContrast={isHighContrast}
                size={isLousa ? 'lg' : 'md'}
                className={boxClass}
              >
                {char}
              </GameTextBox>
            );
          }

          const show = isOver || revealed(char);
          return (
            <GameTextBox
              key={i}
              highContrast={isHighContrast}
              size={isLousa ? 'lg' : 'md'}
              variant={show ? 'success' : 'highlight'}
              className={boxClass}
            >
              {show ? char : ''}
            </GameTextBox>
          );
        })}
      </div>

      <GameFooterBar isFixedFooter={isFixedFooter} isHighContrast={isHighContrast}>
        <VirtualKeyboard
          onPress={handlePress}
          onBackspace={() => {}}
          isHighContrast={isHighContrast}
          isLousa={isLousa}
        />
      </GameFooterBar>
    </div>
  );
}
