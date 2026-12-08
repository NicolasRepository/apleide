'use client';

import { useMemo, useRef, useState } from 'react';
import type { TrocaLetraVizinhancas } from '@/lib/types';
import { GameTextBox, GameButton, GameFooterBar, VirtualKeyboard } from '@/components/GameUI';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';
import {
  hintablePositions,
  isValidNeighbor,
  neighborsOf,
  toGameLetters,
} from './logic';

// Pontos por elo válido adicionado à corrente.
const PONTOS_POR_ELO = 5;

export function TrocaLetraContent({
  palavraInicial,
  tamanhoAlvo,
  vizinhancas,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
}: {
  palavraInicial: string;
  tamanhoAlvo: number;
  vizinhancas: TrocaLetraVizinhancas;
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
}) {
  const start = useMemo(() => toGameLetters(palavraInicial), [palavraInicial]);
  // Corrente de palavras já formadas (forma de jogo). A primeira é a inicial.
  const [chain, setChain] = useState<string[]>([start]);
  // Posição selecionada (índice da letra que será trocada) e dica ativa.
  const [selected, setSelected] = useState<number | null>(null);
  const [hintPos, setHintPos] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const scoreRef = useRef(0);

  const current = chain[chain.length - 1];
  // Alvo mínimo de 2 para sempre exigir ao menos um elo novo.
  const target = Math.max(2, tamanhoAlvo);
  const reachedTarget = chain.length >= target;

  // Acabaram as saídas? (nenhum vizinho válido ainda não usado na corrente)
  const remainingNeighbors = useMemo(
    () => neighborsOf(current, vizinhancas).filter((n) => !chain.includes(toGameLetters(n))),
    [current, vizinhancas, chain]
  );
  const exhausted = remainingNeighbors.length === 0;
  const done = reachedTarget || exhausted;

  const tryLetter = (letter: string) => {
    if (done || selected === null) return;
    const letters = current.split('');
    const newLetter = toGameLetters(letter);
    if (!newLetter) return;
    letters[selected] = newLetter;
    const candidate = letters.join('');

    // Já está na corrente: não aceita repetição.
    if (chain.includes(candidate)) {
      playSound('wrong');
      flashWrong();
      return;
    }

    // Validação: troca de EXATAMENTE uma letra E vizinho válido no grafo curado.
    if (!isValidNeighbor(current, candidate, vizinhancas)) {
      playSound('wrong');
      flashWrong();
      return;
    }

    playSound('correct');
    setFeedback('correct');
    setSelected(null);
    setHintPos(null);
    scoreRef.current += PONTOS_POR_ELO;
    addScore(PONTOS_POR_ELO);
    const nextChain = [...chain, candidate];
    setChain(nextChain);

    const nextRemaining = neighborsOf(candidate, vizinhancas).filter(
      (n) => !nextChain.includes(toGameLetters(n))
    );
    if (nextChain.length >= target || nextRemaining.length === 0) {
      setTimeout(() => complete(scoreRef.current), 700);
    }
  };

  const flashWrong = () => {
    setFeedback('wrong');
    setTimeout(() => setFeedback(null), 400);
  };

  // Dica: revela uma posição que leva a pelo menos um vizinho válido. O grafo
  // garante ao menos uma saída por nó, então para uma palavra com vizinhos a
  // lista nunca é vazia.
  const giveHint = () => {
    if (done) return;
    const positions = hintablePositions(current, vizinhancas);
    if (!positions.length) return;
    const pos = positions[Math.floor(Math.random() * positions.length)];
    setHintPos(pos);
    setSelected(pos);
  };

  const boxClass = cn(
    'inline-flex items-center justify-center !p-0 leading-none font-bold uppercase cursor-pointer',
    isLousa ? 'h-20 w-20 md:h-24 md:w-24 text-4xl md:text-5xl' : 'h-14 w-14 md:h-16 md:w-16 text-2xl md:text-3xl'
  );

  // Alvo interativo: cada posição da palavra atual é um botão tocável para
  // escolher qual letra trocar. Este grupo carrega o aria-label 'Palavra atual'
  // e deve existir exatamente uma vez na tela. No modo rodapé fixo ele vai para
  // dentro do GameFooterBar (ao alcance na parte baixa da lousa); fora dele
  // permanece no corpo.
  const positionSelector = (
    <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Palavra atual">
      {current.split('').map((ch, i) => {
        const isSelected = selected === i;
        const isHint = hintPos === i;
        return (
          <GameTextBox
            key={i}
            highContrast={isHighContrast}
            size={isLousa ? 'lg' : 'md'}
            variant={isSelected ? 'highlight' : feedback === 'correct' ? 'success' : 'default'}
            className={cn(
              boxClass,
              isSelected && 'ring-4 ring-brand-400',
              isHint && 'animate-bounce',
              feedback === 'wrong' && isSelected && 'animate-bounce'
            )}
            role="button"
            aria-pressed={isSelected}
            aria-label={`Posição ${i + 1}, letra ${ch.toUpperCase()}`}
            onClick={() => {
              if (done) return;
              setFeedback(null);
              setSelected(i);
            }}
          >
            {ch.toUpperCase()}
          </GameTextBox>
        );
      })}
    </div>
  );

  // Exibição somente-leitura da palavra atual, usada no corpo quando o seletor
  // interativo está no rodapé fixo. Sem role='button', sem onClick e sem o
  // aria-label de grupo 'Palavra atual' (para não duplicar o alvo interativo).
  const readOnlyWord = (
    <div className="flex flex-wrap items-center justify-center gap-2" aria-hidden="true">
      {current.split('').map((ch, i) => (
        <GameTextBox
          key={i}
          highContrast={isHighContrast}
          size={isLousa ? 'lg' : 'md'}
          variant={selected === i ? 'highlight' : feedback === 'correct' ? 'success' : 'default'}
          className={cn(
            'inline-flex items-center justify-center !p-0 leading-none font-bold uppercase',
            isLousa ? 'h-20 w-20 md:h-24 md:w-24 text-4xl md:text-5xl' : 'h-14 w-14 md:h-16 md:w-16 text-2xl md:text-3xl',
            selected === i && 'ring-4 ring-brand-400'
          )}
        >
          {ch.toUpperCase()}
        </GameTextBox>
      ))}
    </div>
  );

  return (
    <div className={cn('flex flex-col items-center gap-6 p-4 md:p-8', isFixedFooter && 'pb-[62vh]')}>
      {/* Corrente visível de palavras */}
      <div className="w-full max-w-3xl">
        <p className={cn('text-sm md:text-base font-semibold mb-2', isHighContrast ? 'text-black' : 'text-brand-700')}>
          Corrente: {chain.length} / {target}
        </p>
        <div className="flex flex-wrap items-center gap-2" aria-label="Corrente de palavras">
          {chain.map((w, i) => (
            <span key={`${w}-${i}`} className="flex items-center gap-2">
              {i > 0 && <span className="text-xl text-gray-400">→</span>}
              <span
                className={cn(
                  'rounded-lg px-3 py-1 text-lg md:text-xl font-bold uppercase',
                  i === chain.length - 1
                    ? isHighContrast
                      ? 'bg-white text-black border-2 border-black ring-2 ring-black'
                      : 'bg-brand-100 text-brand-800'
                    : isHighContrast
                      ? 'bg-white text-black border-2 border-black'
                      : 'bg-green-100 text-green-800'
                )}
              >
                {w}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Palavra atual. No modo rodapé fixo o alvo interativo vai para o footer
          (ao alcance na parte baixa da lousa) e o corpo mostra apenas a leitura. */}
      <div className="w-full max-w-3xl">
        <p className="text-sm font-semibold text-gray-600 mb-2 text-center">
          {isFixedFooter ? 'Palavra atual' : 'Toque em uma letra e escolha outra no teclado'}
        </p>
        {isFixedFooter ? readOnlyWord : positionSelector}
      </div>

      <GameFooterBar isFixedFooter={isFixedFooter} isHighContrast={isHighContrast} tall={isFixedFooter}>
        <div className="flex flex-col items-center gap-3">
          {isFixedFooter && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm font-semibold text-gray-600 text-center">
                Toque em uma letra e escolha outra no teclado
              </p>
              {positionSelector}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <GameButton
              variant="secondary"
              size={isLousa ? 'lg' : 'md'}
              highContrast={isHighContrast}
              onClick={giveHint}
              disabled={done}
            >
              💡 Dica
            </GameButton>
            <GameButton
              variant="primary"
              size={isLousa ? 'lg' : 'md'}
              highContrast={isHighContrast}
              onClick={() => complete(scoreRef.current)}
              disabled={done}
            >
              Encerrar corrente
            </GameButton>
          </div>
          <VirtualKeyboard
            onPress={tryLetter}
            onBackspace={() => setSelected(null)}
            isHighContrast={isHighContrast}
            isLousa={isLousa}
          />
        </div>
      </GameFooterBar>
    </div>
  );
}
