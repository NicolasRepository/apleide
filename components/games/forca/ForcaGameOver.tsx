'use client';

import { GameButton } from '@/components/GameUI';
import { cn } from '@/lib/utils';

// Tela de fim de jogo (derrota) exclusiva da Forca. Diferente da tela de
// vitória do GameShell: sem comemoração, mostra a resposta correta e fica
// visível até o aluno escolher recomeçar ou voltar ao menu.
export function ForcaGameOver({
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
