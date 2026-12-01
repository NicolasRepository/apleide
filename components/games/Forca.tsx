'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '@/lib/types';
import { GameShell, GameButton, GameTextBox, GameFooterBar, VirtualKeyboard } from '@/components/GameUI';
import { isLetter, stripAccents } from '@/lib/game-utils';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';
import { Heart } from 'lucide-react';

const MAX_LIVES = 5;

// Chave namespaced para guardar a lista digitada pelo professor no
// localStorage do navegador. Persistência local por dispositivo: evita perder
// a lista ao sair sem querer da tela de configuração. Não usa o banco.
const FORCA_PALAVRAS_KEY = 'apleide:forca:palavras';

type ForcaMode = 'normal' | 'infinito';

interface ForcaRound {
  answer: string;
  mode: ForcaMode;
  // Lista completa digitada pelo professor, para re-sortear novas palavras sem
  // voltar à tela de configuração.
  entries: string[];
  // Contador de sorteios: usado como parte da key do ForcaContent para forçar
  // a remontagem (zera vidas/letras/erros) mesmo quando a palavra sorteada é a
  // mesma de antes.
  drawCount: number;
}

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

function ForcaSetupScreen({
  onStart,
  onExit,
}: {
  onStart: (round: { answer: string; mode: ForcaMode; entries: string[] }) => void;
  onExit?: () => void;
}) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<ForcaMode>('normal');

  // Hidrata a lista a partir do localStorage apenas após a montagem no cliente.
  // Não lemos localStorage no inicializador do useState para evitar divergência
  // de hidratação no App Router (SSR renderiza com '').
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(FORCA_PALAVRAS_KEY);
      if (stored) setText(stored);
    } catch {
      // Ignora erros de modo privado/cota silenciosamente.
    }
  }, []);

  // Salva a cada mudança para que a lista sobreviva a uma saída acidental.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(FORCA_PALAVRAS_KEY, text);
    } catch {
      // Ignora erros de modo privado/cota silenciosamente.
    }
  }, [text]);

  const entries = useMemo(
    () =>
      text
        .split('\n')
        .map((line) => line.trim())
        // Só aceita linhas com pelo menos uma letra para adivinhar; uma linha
        // apenas com números ou pontuação não teria como ser jogada.
        .filter((line) => line.length > 0 && line.split('').some(isLetter)),
    [text]
  );

  const canStart = entries.length > 0;

  const handleStart = () => {
    if (!canStart) return;
    const answer = entries[Math.floor(Math.random() * entries.length)];
    onStart({ answer, mode, entries });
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

      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">Jogo da Forca</h1>

      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div>
          <label htmlFor="forca-palavras" className="block text-sm font-semibold text-gray-700 mb-2">
            Digite as palavras ou frases
          </label>
          <textarea
            id="forca-palavras"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={'Ex.:\nLeão\nMeu nome é Ana\nCavalo'}
            className="w-full rounded-xl border-2 border-brand-200 px-3 py-2 text-base focus:border-brand-400 focus:outline-none resize-y"
          />
          <p className="mt-2 text-sm text-gray-500">
            Uma palavra ou frase por linha. Cada linha precisa ter pelo menos uma
            letra. O jogo sorteia uma delas ao começar.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">Modo de jogo</p>
          <div className="flex flex-wrap gap-3">
            <GameButton
              variant={mode === 'normal' ? 'primary' : 'secondary'}
              size="md"
              onClick={() => setMode('normal')}
            >
              ❤️ Normal (5 vidas)
            </GameButton>
            <GameButton
              variant={mode === 'infinito' ? 'primary' : 'secondary'}
              size="md"
              onClick={() => setMode('infinito')}
            >
              ∞ Modo infinito
            </GameButton>
          </div>
          <p className="mt-2 text-sm text-gray-500">
            {mode === 'normal'
              ? 'No modo normal, cada erro perde um coração. Ao perder todos, o jogo acaba.'
              : 'No modo infinito, as tentativas são à vontade e o jogo nunca acaba por erro.'}
          </p>
        </div>

        <GameButton variant="success" size="xl" onClick={handleStart} disabled={!canStart}>
          Começar
        </GameButton>
      </div>
    </div>
  );
}

function ForcaContent({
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

// Tela de fim de jogo (derrota) exclusiva da Forca. Diferente da tela de
// vitória do GameShell: sem comemoração, mostra a resposta correta e fica
// visível até o aluno escolher recomeçar ou voltar ao menu.
function ForcaGameOver({
  answer,
  isHighContrast,
  onReplaySame,
  onReplayNew,
  onRestart,
  onExit,
}: {
  answer: string;
  isHighContrast: boolean;
  onReplaySame: () => void;
  onReplayNew: () => void;
  onRestart: () => void;
  onExit?: () => void;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 p-6 text-center animate-pop-in">
      <div className="text-6xl">💔</div>
      <h2 className={cn('text-3xl md:text-4xl font-bold', isHighContrast ? 'text-black' : 'text-red-600')}>
        Fim de jogo
      </h2>
      <p className={cn('text-lg', isHighContrast ? 'text-black' : 'text-gray-600')}>
        As vidas acabaram. A resposta correta era:
      </p>
      <p
        className={cn(
          'text-2xl md:text-3xl font-bold uppercase break-words',
          isHighContrast ? 'text-black' : 'text-brand-600'
        )}
      >
        {answer}
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <GameButton variant="primary" highContrast={isHighContrast} size="lg" onClick={onReplaySame}>
          Jogar Novamente
        </GameButton>
        <GameButton variant="primary" highContrast={isHighContrast} size="lg" onClick={onReplayNew}>
          Nova palavra sorteada
        </GameButton>
        <GameButton variant="secondary" highContrast={isHighContrast} size="lg" onClick={onRestart}>
          Novas palavras
        </GameButton>
        {onExit && (
          <GameButton variant="ghost" highContrast={isHighContrast} size="lg" onClick={onExit}>
            Voltar ao Menu
          </GameButton>
        )}
      </div>
    </div>
  );
}
