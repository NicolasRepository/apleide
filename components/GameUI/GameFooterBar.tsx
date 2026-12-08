'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  isFixedFooter: boolean;
  isHighContrast: boolean;
  /**
   * Quando isFixedFooter for true, usa uma altura máxima maior e rolável
   * (max-h-[60vh]) para acomodar conteúdo interativo maior, como o tabuleiro
   * do jogo da Memória. Quando false/omitido, mantém a altura padrão
   * (max-h-72) usada pelos demais jogos.
   */
  tall?: boolean;
  children: ReactNode;
}

export function GameFooterBar({ isFixedFooter, isHighContrast, tall = false, children }: Props) {
  return (
    <div
      className={cn(
        'w-full border-t-2 shadow-lg',
        isFixedFooter
          ? cn(
              'fixed bottom-0 left-0 right-0 z-30 overflow-y-auto py-3 px-3 md:py-4 md:px-6',
              tall ? 'max-h-[60vh]' : 'max-h-72'
            )
          : 'mt-6 py-3 px-3 rounded-xl border-2',
        isHighContrast ? 'bg-white border-black' : 'bg-white border-brand-200'
      )}
    >
      {children}
    </div>
  );
}
