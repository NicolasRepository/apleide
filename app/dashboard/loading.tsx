import { Skeleton } from '@/components/ui/skeleton';
import { GameCardGridSkeleton } from '@/components/ui/page-skeletons';

// Fallback de navegação do App Router para a rota /dashboard, exibido
// enquanto o segmento é carregado. Mantido como JSX puro, sem 'use client'
// nem hooks de cliente. O carregamento do catálogo em si acontece no cliente
// (app/dashboard/page.tsx) e reutiliza o mesmo skeleton em DashboardClient.
export default function DashboardLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 md:px-6 md:py-12">
        <div className="mb-8">
          <Skeleton className="h-10 w-72 mb-3" />
          <Skeleton className="h-5 w-96" />
        </div>

        <div className="mb-8 max-w-md">
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        <GameCardGridSkeleton />
      </main>
    </div>
  );
}
