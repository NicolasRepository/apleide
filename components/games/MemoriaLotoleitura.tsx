'use client';

import { useMemo, useRef, useState } from 'react';
import type { GameProps, LotoleituraWord } from '@/lib/types';
import { GameShell, GameFooterBar } from '@/components/GameUI';
import { MemoriaLotoleituraSelectScreen, type MemoriaCount } from './MemoriaLotoleituraSelectScreen';
import { useImagePreload } from '@/hooks/use-image-preload';
import { GameImagesLoading } from '@/components/ui/page-skeletons';
import { shuffle } from '@/lib/game-utils';
import { playSound } from '@/lib/audio';
import { cn } from '@/lib/utils';

type CardKind = 'image' | 'name';

interface MemoryCard {
  id: string; // id único da carta
  wordId: string; // chave do par
  kind: CardKind;
  word: LotoleituraWord;
}

const POINTS_PER_PAIR = 10;

interface MemoriaRound {
  count: MemoriaCount;
  words: LotoleituraWord[];
}

export function MemoriaLotoleitura({ game, onScore, onComplete, onExit }: GameProps) {
  const [round, setRound] = useState<MemoriaRound | null>(null);
  const [pool, setPool] = useState<LotoleituraWord[]>([]);

  if (round === null) {
    return (
      <MemoriaLotoleituraSelectScreen
        onSelect={(count, words) => {
          setPool(words);
          setRound({ count, words: shuffle(words) });
        }}
        onExit={onExit}
      />
    );
  }

  // Sorteia um novo conjunto de imagens da mesma quantidade, reembaralhando a
  // lista completa para que buildDeck fatie um recorte diferente.
  const drawNewSet = () => {
    if (!pool.length) return;
    setRound({ count: round.count, words: shuffle(pool) });
  };

  return (
    <GameShell
      title={game.title}
      description={game.description ?? undefined}
      onScore={onScore}
      onComplete={onComplete}
      onExit={onExit}
      extraCompleteAction={{ label: 'Escolher quantidade', onClick: () => setRound(null) }}
      replayNewAction={{ label: 'Sortear novas imagens', onReplayNew: drawNewSet }}
    >
      {({ isHighContrast, isFixedFooter, isLousa, addScore, complete }) => (
        <MemoriaContent
          count={round.count}
          words={round.words}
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

function buildDeck(words: LotoleituraWord[], count: number): MemoryCard[] {
  const chosen = words.slice(0, count);
  const cards: MemoryCard[] = [];
  for (const word of chosen) {
    cards.push({ id: `${word.id}-image`, wordId: word.id, kind: 'image', word });
    cards.push({ id: `${word.id}-name`, wordId: word.id, kind: 'name', word });
  }
  return shuffle(cards);
}

// Exportado para teste: o tabuleiro é a parte interativa do jogo e precisa ser
// exercitada diretamente (virar cartas, casar pares) sem passar pela tela de
// seleção/hooks de dados.
export function MemoriaContent({
  count,
  words,
  isHighContrast,
  isFixedFooter,
  isLousa,
  addScore,
  complete,
}: {
  count: MemoriaCount;
  words: LotoleituraWord[];
  isHighContrast: boolean;
  isFixedFooter: boolean;
  isLousa: boolean;
  addScore: (p: number) => void;
  complete: (s: number) => void;
}) {
  // As palavras já chegam buscadas e embaralhadas da tela de seleção; aqui só
  // montamos o baralho uma vez por partida. buildDeck faz o slice pela quantidade.
  const deck = useMemo(() => buildDeck(words, count), [words, count]);
  const actualPairs = useMemo(() => Math.min(words.length, count), [words.length, count]);

  // Pré-carrega as imagens do recorte efetivamente usado nesta partida antes de
  // revelar o tabuleiro, para que nenhuma carta apareça carregando.
  const imageUrls = useMemo(() => words.slice(0, count).map((w) => w.image_url), [words, count]);
  const { ready } = useImagePreload(imageUrls);

  const [flipped, setFlipped] = useState<string[]>([]); // ids das cartas viradas (máx 2)
  const [matched, setMatched] = useState<Set<string>>(new Set()); // wordIds já casados
  const [locked, setLocked] = useState(false); // bloqueia cliques durante a volta do par errado
  const scoreRef = useRef(0);

  const handleFlip = (card: MemoryCard) => {
    if (locked) return;
    if (matched.has(card.wordId)) return;
    if (flipped.includes(card.id)) return;
    if (flipped.length === 2) return;

    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);

    if (nextFlipped.length !== 2) return;

    const [firstId, secondId] = nextFlipped;
    const first = deck.find((c) => c.id === firstId)!;
    const second = deck.find((c) => c.id === secondId)!;

    const isMatch =
      first.wordId === second.wordId && first.kind !== second.kind;

    if (isMatch) {
      playSound('correct');
      scoreRef.current += POINTS_PER_PAIR;
      addScore(POINTS_PER_PAIR);
      const nextMatched = new Set(matched);
      nextMatched.add(first.wordId);
      setMatched(nextMatched);
      setFlipped([]);

      if (nextMatched.size === actualPairs) {
        setTimeout(() => complete(scoreRef.current), 600);
      }
    } else {
      playSound('wrong');
      setLocked(true);
      setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 700);
    }
  };

  // No modo rodapé fixo o tabuleiro vai para dentro de um GameFooterBar rolável
  // (altura limitada). Para caber bem, adensamos a grade: mais colunas e cartas
  // menores, deixando o overflow-y-auto do footer cuidar do excesso de altura.
  const gridColsClass = cn(
    'grid gap-3 justify-center',
    isFixedFooter
      ? count === 5
        ? 'grid-cols-5 sm:grid-cols-6 md:grid-cols-8'
        : count === 10
        ? 'grid-cols-5 sm:grid-cols-8 md:grid-cols-10'
        : 'grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12'
      : count === 5
      ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5'
      : count === 10
      ? 'grid-cols-4 sm:grid-cols-5 md:grid-cols-5 lg:grid-cols-8'
      : 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10'
  );

  const cardSizeClass = isFixedFooter
    ? isLousa
      ? 'h-20 w-20 md:h-24 md:w-24'
      : 'h-16 w-16 md:h-20 md:w-20'
    : isLousa
    ? 'h-28 w-28 md:h-32 md:w-32'
    : 'h-20 w-20 md:h-24 md:w-24';

  // Enquanto as imagens do tabuleiro não estiverem decodificadas, mantém a tela
  // de carregamento.
  if (!ready) {
    return <GameImagesLoading />;
  }

  // Tabuleiro de cartas: é a parte interativa (clicável/tocável) do jogo.
  // Preserva onClick=handleFlip, disabled=isMatched, aria-label por carta e as
  // classes de face/cor/estado.
  const board = (
    <div className={gridColsClass}>
      {deck.map((card) => {
        const isMatched = matched.has(card.wordId);
        const isFaceUp = isMatched || flipped.includes(card.id);

        return (
          <button
            key={card.id}
            onClick={() => handleFlip(card)}
            disabled={isMatched}
            aria-label={isFaceUp ? (card.kind === 'name' ? card.word.word : `Imagem de ${card.word.word}`) : 'Carta virada'}
            className={cn(
              'flex items-center justify-center rounded-2xl border-2 p-1 transition-all duration-200 shadow-sm',
              cardSizeClass,
              isFaceUp
                ? isHighContrast
                  ? 'border-black bg-white'
                  : isMatched
                  ? 'border-green-400 bg-green-50'
                  : 'border-brand-400 bg-white'
                : isHighContrast
                ? 'border-black bg-black text-white hover:bg-gray-800'
                : 'border-brand-300 bg-brand-500 text-white hover:bg-brand-600'
            )}
          >
            {isFaceUp ? (
              card.kind === 'image' ? (
                <img
                  src={card.word.image_url}
                  alt={card.word.word}
                  className="h-full w-full object-contain rounded-lg"
                />
              ) : (
                <span className="text-center text-sm md:text-base font-bold text-gray-800 capitalize break-words px-1">
                  {card.word.word}
                </span>
              )
            ) : (
              <span className="text-3xl md:text-4xl font-bold select-none">?</span>
            )}
          </button>
        );
      })}
    </div>
  );

  // Aviso de leitura (não interativo): fica sempre no corpo, acima do footer.
  const notice = actualPairs < count && (
    <p className="text-center text-sm text-gray-500">
      Há apenas {words.length} {words.length === 1 ? 'imagem cadastrada' : 'imagens cadastradas'}. Jogando com {actualPairs} {actualPairs === 1 ? 'par' : 'pares'}.
    </p>
  );

  // Decisão de design (rodapé fixo): as cartas são o único elemento que a
  // criança toca, então no modo lousa elas precisam ficar ao alcance na parte
  // baixa da tela. Como o jogo pode ter até 20 pares (40 cartas), o tabuleiro
  // vai para dentro de um GameFooterBar na variante alta (tall), fixado na base
  // e rolável (overflow-y-auto), com cartas menores e mais colunas para
  // aproveitar a largura. Fora do modo rodapé fixo, o tabuleiro continua no
  // corpo exatamente como antes (sem regressão).
  if (isFixedFooter) {
    return (
      <div className="flex flex-col items-center gap-6 p-4 md:p-8 pb-[62vh]">
        {notice}
        <GameFooterBar isFixedFooter isHighContrast={isHighContrast} tall>
          <div className="flex flex-col items-center gap-3">{board}</div>
        </GameFooterBar>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 p-4 md:p-8">
      {notice}
      {board}
    </div>
  );
}
