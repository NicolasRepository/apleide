import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

/**
 * Skeletons reutilizáveis construídos sobre a primitiva Skeleton
 * (components/ui/skeleton.tsx). Cada skeleton reproduz o layout final
 * da tela correspondente (grade, espaçamentos e tamanhos dos elementos),
 * usando o estilo animate-pulse/muted da primitiva.
 */

interface GameCardGridSkeletonProps {
  /** Quantidade de cards exibidos enquanto os jogos carregam. */
  count?: number;
}

/**
 * Espelha a grade de cards do dashboard: bloco de imagem + título +
 * descrição + linha de rodapé, em uma grade responsiva
 * sm:grid-cols-2 lg:grid-cols-3.
 */
export function GameCardGridSkeleton({ count = 6 }: GameCardGridSkeletonProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="h-full border-2 border-brand-100 overflow-hidden">
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="p-5">
            <Skeleton className="h-6 w-3/4 mb-3" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-5/6 mb-4" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Espelha a tela do perfil: card de cabeçalho (avatar + nome + e-mail +
 * botão), dois cards de estatística e uma lista de histórico.
 */
export function ProfileSkeleton({ historyRows = 4 }: { historyRows?: number }) {
  return (
    <>
      {/* Cabeçalho */}
      <Card className="p-6 mb-8 border-2 border-brand-100">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-2xl" />
          <div className="flex-1">
            <Skeleton className="h-7 w-48 mb-2" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-10 w-20 rounded-md" />
        </div>
      </Card>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i} className="p-5 border-2 border-brand-100">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div>
                <Skeleton className="h-7 w-12 mb-2" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Histórico */}
      <Skeleton className="h-6 w-48 mb-4" />
      <div className="space-y-2">
        {Array.from({ length: historyRows }).map((_, i) => (
          <Card key={i} className="p-4 border-2 border-brand-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div>
                <Skeleton className="h-4 w-40 mb-2" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" />
          </Card>
        ))}
      </div>
    </>
  );
}

/**
 * Skeleton de página inteira para o carregamento de um jogo
 * (jogar/[slug]) e outros estados de carregamento centralizados.
 */
export function GameLoadingSkeleton() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 bg-gradient-to-b from-brand-50 to-white">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full max-w-md rounded-2xl" />
      <div className="flex flex-col gap-3 w-full max-w-md">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

interface GameImagesLoadingProps {
  /** Mensagem exibida abaixo do skeleton. Padrão: 'Carregando imagens...'. */
  message?: string;
}

/**
 * Tela de carregamento de página inteira usada enquanto as imagens de um jogo
 * são decodificadas (Lotoleitura / MemoriaLotoleitura). Reaproveita o mesmo
 * visual gradiente/skeleton do GameLoadingSkeleton para que o carregamento de
 * dados e o de imagens formem uma única tela contínua, acrescentando uma
 * mensagem em português.
 */
export function GameImagesLoading({ message = 'Carregando imagens...' }: GameImagesLoadingProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 bg-gradient-to-b from-brand-50 to-white">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full max-w-md rounded-2xl" />
      <div className="flex flex-col gap-3 w-full max-w-md">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <p className="text-gray-500" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}

/**
 * Lista de skeletons que espelha a lista de músicas do SongSelectScreen.
 */
export function SongListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

/**
 * Skeleton compacto para o carregamento de uma música dentro do jogo
 * (TextoLacunado / TextoFatiado / FatiadoELacunado). Espelha a coluna de
 * linhas empilhadas da música, usando o mesmo padding p-6 do estado final.
 */
export function GameLineSkeleton({ lines = 5 }: { lines?: number }) {
  return (
    <div className="p-6 flex flex-col gap-3">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-full rounded-lg" />
      ))}
    </div>
  );
}

/**
 * Grade de skeletons que espelha a grade de imagens do
 * LotoleituraSelectScreen (grid-cols-2 sm:grid-cols-3 md:grid-cols-4).
 */
export function ImageGridSkeleton({ items = 8 }: { items?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto p-1">
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-2 rounded-xl border-2 border-brand-200 bg-white p-2"
        >
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
