'use client';

import { useMemo, useRef, useState } from 'react';
import type { FabricaMonte } from '@/lib/types';
import { GameTextBox, GameButton, GameFooterBar } from '@/components/GameUI';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';
import { canFormFromMonte, isWordInClosedList, toGameLetters } from './logic';

// Pontos por palavra descoberta.
const PONTOS_POR_PALAVRA = 5;

// Quantas palavras a turma precisa descobrir para concluir a rodada. Fica
// limitado ao tamanho da lista fechada do monte para nunca ficar impossível.
function targetFor(monte: FabricaMonte): number {
  return Math.min(5, monte.palavras.length);
}

interface TileChar {
  // índice estável dentro do monte, para diferenciar letras repetidas.
  id: number;
  char: string;
}

export function FabricaContent({
  monte,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
}: {
  monte: FabricaMonte;
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
}) {
  // Letras do monte, já saneadas e com id estável.
  const tiles = useMemo<TileChar[]>(
    () =>
      toGameLetters(monte.letras)
        .split('')
        .map((char, id) => ({ id, char })),
    [monte.letras]
  );

  const target = useMemo(() => targetFor(monte), [monte]);

  // Letras atualmente na bandeja (ids do monte, na ordem em que foram colocadas).
  const [tray, setTray] = useState<number[]>([]);
  // Palavras já descobertas nesta rodada (forma de jogo, minúscula sem acento).
  const [mural, setMural] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const scoreRef = useRef(0);
  const done = mural.length >= target;

  const trayWord = tray.map((id) => tiles[id].char).join('');

  const sendToTray = (id: number) => {
    if (done) return;
    if (tray.includes(id)) return;
    setFeedback(null);
    setTray((prev) => [...prev, id]);
  };

  const returnToMonte = (id: number) => {
    if (done) return;
    setFeedback(null);
    setTray((prev) => prev.filter((t) => t !== id));
  };

  const clearTray = () => {
    setFeedback(null);
    setTray([]);
  };

  const checkWord = () => {
    const word = trayWord;
    if (word.length < 2) return;

    // Validação SOMENTE contra a lista fechada do monte (modo curado).
    // canFormFromMonte é uma salvaguarda: a bandeja já vem do próprio monte.
    const valid = isWordInClosedList(monte.palavras, word) && canFormFromMonte(monte.letras, word);

    if (!valid) {
      playSound('wrong');
      setFeedback('wrong');
      return;
    }

    const normalized = toGameLetters(word);
    // Não registra a mesma palavra duas vezes no mural.
    if (mural.includes(normalized)) {
      playSound('wrong');
      setFeedback('wrong');
      return;
    }

    playSound('correct');
    setFeedback('correct');
    scoreRef.current += PONTOS_POR_PALAVRA;
    addScore(PONTOS_POR_PALAVRA);
    const nextMural = [...mural, normalized];
    setMural(nextMural);
    setTray([]);

    if (nextMural.length >= target) {
      setTimeout(() => complete(scoreRef.current), 700);
    }
  };

  const finishRound = () => {
    complete(scoreRef.current);
  };

  const tileClass = cn(
    'inline-flex items-center justify-center !p-0 leading-none font-bold uppercase select-none cursor-pointer',
    isLousa ? 'h-20 w-20 md:h-24 md:w-24 text-4xl md:text-5xl' : 'h-14 w-14 md:h-16 md:w-16 text-2xl md:text-3xl'
  );

  const pileTiles = tiles.filter((t) => !tray.includes(t.id));

  // Bandeja interativa: letras já colocadas, cada uma é um botão tocável que
  // devolve a letra ao monte. Carrega o aria-label de grupo 'Bandeja de
  // montagem' e deve existir exatamente uma vez na tela. No modo rodapé fixo
  // vai para dentro do GameFooterBar (ao alcance na parte baixa da lousa); fora
  // dele permanece no corpo.
  const trayBlock = (
    <div className="w-full max-w-3xl">
      <p className="text-sm font-semibold text-gray-600 mb-2 text-center">Bandeja</p>
      <div
        className={cn(
          'flex flex-wrap items-center justify-center gap-2 rounded-2xl border-4 border-dashed p-3 min-h-[6rem]',
          feedback === 'correct'
            ? 'border-green-400 bg-green-50'
            : feedback === 'wrong'
              ? 'border-red-400 bg-red-50 animate-bounce'
              : isHighContrast
                ? 'border-black'
                : 'border-brand-300 bg-brand-50/40'
        )}
        aria-label="Bandeja de montagem"
      >
        {tray.length === 0 ? (
          <span className="text-sm text-gray-400">Toque nas letras abaixo para montar uma palavra</span>
        ) : (
          tray.map((id) => (
            <GameTextBox
              key={id}
              highContrast={isHighContrast}
              size={isLousa ? 'lg' : 'md'}
              variant={feedback === 'correct' ? 'success' : feedback === 'wrong' ? 'error' : 'highlight'}
              className={tileClass}
              role="button"
              aria-label={`Devolver letra ${tiles[id].char.toUpperCase()}`}
              onClick={() => returnToMonte(id)}
            >
              {tiles[id].char.toUpperCase()}
            </GameTextBox>
          ))
        )}
      </div>
    </div>
  );

  // Monte interativo: letras disponíveis, cada uma é um botão tocável que envia
  // a letra para a bandeja. Carrega o aria-label de grupo 'Monte de letras' e
  // deve existir exatamente uma vez na tela. No modo rodapé fixo vai para dentro
  // do GameFooterBar; fora dele permanece no corpo.
  const pileBlock = (
    <div className="w-full max-w-3xl">
      <p className="text-sm font-semibold text-gray-600 mb-2 text-center">Monte</p>
      <div className="flex flex-wrap items-center justify-center gap-3" aria-label="Monte de letras">
        {pileTiles.map((t) => (
          <GameTextBox
            key={t.id}
            highContrast={isHighContrast}
            size={isLousa ? 'lg' : 'md'}
            className={tileClass}
            role="button"
            aria-label={`Letra ${t.char.toUpperCase()}`}
            onClick={() => sendToTray(t.id)}
          >
            {t.char.toUpperCase()}
          </GameTextBox>
        ))}
      </div>
    </div>
  );

  // Botões de ação da rodada. Ficam sempre dentro do GameFooterBar.
  const actionButtons = (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <GameButton
        variant="success"
        size={isLousa ? 'lg' : 'md'}
        highContrast={isHighContrast}
        onClick={checkWord}
        disabled={done || tray.length < 2}
        silentClick
      >
        Confirmar palavra
      </GameButton>
      <GameButton
        variant="secondary"
        size={isLousa ? 'lg' : 'md'}
        highContrast={isHighContrast}
        onClick={clearTray}
        disabled={done || tray.length === 0}
      >
        Outra palavra com estas letras
      </GameButton>
      <GameButton
        variant="primary"
        size={isLousa ? 'lg' : 'md'}
        highContrast={isHighContrast}
        onClick={finishRound}
        disabled={done}
      >
        Encerrar rodada
      </GameButton>
    </div>
  );

  return (
    <div className={cn('flex flex-col items-center gap-6 p-4 md:p-8', isFixedFooter && 'pb-[60vh] md:pb-[60vh]')}>
      {/* Mural de palavras descobertas (leitura, sempre no corpo) */}
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-between mb-2">
          <p className={cn('text-sm md:text-base font-semibold', isHighContrast ? 'text-black' : 'text-brand-700')}>
            Palavras descobertas: {mural.length} / {target}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 min-h-[2.5rem]" aria-label="Mural de palavras descobertas">
          {mural.length === 0 ? (
            <span className="text-sm text-gray-400">Nenhuma palavra ainda. Monte uma na bandeja!</span>
          ) : (
            mural.map((w) => (
              <span
                key={w}
                className={cn(
                  'rounded-lg px-3 py-1 text-base md:text-lg font-bold uppercase',
                  isHighContrast ? 'bg-white text-black border-2 border-black' : 'bg-green-100 text-green-800'
                )}
              >
                {w}
              </span>
            ))
          )}
        </div>
      </div>

      {/* No modo rodapé fixo, Bandeja e Monte (interativos) vão para o footer,
          ao alcance na parte baixa da lousa. No modo normal ficam no corpo. */}
      {!isFixedFooter && trayBlock}
      {!isFixedFooter && pileBlock}

      <GameFooterBar isFixedFooter={isFixedFooter} isHighContrast={isHighContrast} tall={isFixedFooter}>
        <div className="flex flex-col items-center gap-3">
          {isFixedFooter && (
            <>
              {trayBlock}
              {pileBlock}
            </>
          )}
          {actionButtons}
        </div>
      </GameFooterBar>
    </div>
  );
}
