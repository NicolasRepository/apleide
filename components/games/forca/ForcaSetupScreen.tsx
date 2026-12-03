'use client';

import { useEffect, useMemo, useState } from 'react';
import { GameButton } from '@/components/GameUI';
import { isLetter } from '@/lib/game-utils';
import { FORCA_PALAVRAS_KEY, type ForcaMode } from './types';

export function ForcaSetupScreen({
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
