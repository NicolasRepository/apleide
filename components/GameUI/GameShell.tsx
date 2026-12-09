'use client';

import { useState, useCallback, type ReactNode } from 'react';
import type { AccessibilitySettings } from '@/lib/types';
import { DEFAULT_ACCESSIBILITY, ELEMENT_SCALE_DEFAULT } from '@/lib/types';
import { GameLayout } from './GameLayout';
import { GameCompleteScreen } from './GameCompleteScreen';
import { playSound } from '@/lib/audio';

interface GameShellProps {
  title: string;
  description?: string;
  onExit?: () => void;
  onScore?: (score: number) => void;
  onComplete?: (finalScore: number) => void;
  extraCompleteAction?: { label: string; onClick: () => void }; // NOVO
  // Ação "jogar novamente com conteúdo sorteado": o jogo sorteia um novo
  // conteúdo (palavra/imagem/música). O GameShell cuida de sair da tela de
  // conclusão e zerar a pontuação antes de chamar onReplayNew.
  replayNewAction?: { label: string; onReplayNew: () => void };
  children: (props: {
    settings: AccessibilitySettings;
    score: number;
    setScore: (score: number) => void;
    addScore: (points: number) => void;
    complete: (finalScore: number) => void;
    isHighContrast: boolean;
    isFixedFooter: boolean;
    isLousa: boolean;
  }) => ReactNode;
}

export function GameShell({
  title,
  description,
  onExit,
  onScore,
  onComplete,
  extraCompleteAction,
  replayNewAction,
  children,
}: GameShellProps) {
  const [settings, setSettings] = useState<AccessibilitySettings>(DEFAULT_ACCESSIBILITY);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  const handleScore = useCallback((newScore: number) => {
    setScore(newScore);
    onScore?.(newScore);
  }, [onScore]);

  const handleAddScore = useCallback((points: number) => {
    setScore((prev) => {
      const next = prev + points;
      onScore?.(next);
      return next;
    });
  }, [onScore]);

  const handleComplete = useCallback((finishedScore: number) => {
    // Som de fim de exercício: dispara uma única vez ao concluir o jogo.
    playSound('complete');
    setFinalScore(finishedScore);
    setFinished(true);
    onComplete?.(finishedScore);
  }, [onComplete]);

  const handlePlayAgain = useCallback(() => {
    setFinished(false);
    setScore(0);
    setResetKey((k) => k + 1);
  }, []);

  // Sai da tela de conclusão e zera o estado interno, depois pede ao jogo um
  // novo conteúdo sorteado. Assim cada jogo só precisa fornecer o sorteio.
  const handleReplayNew = useCallback(() => {
    setFinished(false);
    setScore(0);
    setResetKey((k) => k + 1);
    replayNewAction?.onReplayNew();
  }, [replayNewAction]);

  const isHighContrast = settings.visualMode === 'alto_contraste';
  const isFixedFooter = settings.layoutMode === 'rodape_fixo';
  const isLousa = settings.deviceMode === 'lousa';
  const elementScale = settings.elementScale ?? ELEMENT_SCALE_DEFAULT;

  return (
    <GameLayout title={title} description={description} settings={settings} onSettingsChange={setSettings} score={score} onExit={onExit} elementScale={elementScale}>
      {finished ? (
        <GameCompleteScreen
          score={finalScore}
          isHighContrast={isHighContrast}
          onPlayAgain={handlePlayAgain}
          onExit={onExit}
          extraAction={extraCompleteAction}
          replayNewAction={replayNewAction ? { label: replayNewAction.label, onClick: handleReplayNew } : undefined}
        />
      ) : (
        <div key={resetKey}>
          {children({ settings, score, setScore: handleScore, addScore: handleAddScore, complete: handleComplete, isHighContrast, isFixedFooter, isLousa })}
        </div>
      )}
    </GameLayout>
  );
}
