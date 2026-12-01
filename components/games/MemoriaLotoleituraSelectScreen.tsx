'use client';

import { useMemo } from 'react';
import { useLotoleituraWords } from '@/hooks/use-games';
import { useImagePreload } from '@/hooks/use-image-preload';
import { GameButton } from '@/components/GameUI';
import type { LotoleituraWord } from '@/lib/types';

export type MemoriaCount = 5 | 10 | 20;

const OPTIONS: MemoriaCount[] = [5, 10, 20];

interface Props {
  // Recebe a quantidade escolhida junto com a lista de palavras já buscada e
  // embaralhada aqui, para o conteúdo do jogo não refazer fetch/shuffle.
  onSelect: (count: MemoriaCount, words: LotoleituraWord[]) => void;
  onExit?: () => void;
}

export function MemoriaLotoleituraSelectScreen({ onSelect, onExit }: Props) {
  const { words, loading } = useLotoleituraWords();
  const available = words.length;

  // Pré-carrega todas as imagens para manter uma única tela de carregamento até
  // que os dados cheguem E as imagens estejam decodificadas.
  const imageUrls = useMemo(() => words.map((w) => w.image_url), [words]);
  const { ready } = useImagePreload(imageUrls);
  const isLoading = loading || !ready;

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

      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">Quantas imagens você quer jogar?</h1>

      {isLoading ? (
        <p className="text-gray-500">Carregando imagens...</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            {OPTIONS.map((count) => {
              const notEnough = available < count;
              return (
                <GameButton
                  key={count}
                  variant="primary"
                  size="xl"
                  onClick={() => onSelect(count, words)}
                  disabled={notEnough}
                >
                  {count} imagens
                </GameButton>
              );
            })}
          </div>

          {available === 0 ? (
            <p className="text-center text-gray-400">Nenhuma imagem cadastrada ainda.</p>
          ) : available < OPTIONS[OPTIONS.length - 1] ? (
            <p className="text-center text-gray-500">
              Há {available} {available === 1 ? 'imagem cadastrada' : 'imagens cadastradas'}. Cadastre mais imagens para liberar as opções maiores.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
