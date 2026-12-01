import { ProfileSkeleton } from '@/components/ui/page-skeletons';

// Exibido pelo App Router durante a transição para a rota /perfil.
// JSX puro, sem 'use client' nem hooks de cliente.
export default function PerfilLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-8 md:px-6 md:py-12">
        <ProfileSkeleton />
      </main>
    </div>
  );
}
