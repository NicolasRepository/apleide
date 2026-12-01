'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProfileSkeleton } from '@/components/ui/page-skeletons';
import { Sparkles, User, Mail, KeyRound, ChevronRight } from 'lucide-react';

const configOptions = [
  {
    href: '/perfil/nome',
    icon: User,
    title: 'Alterar nome',
    description: 'Atualize o nome exibido no seu perfil.',
  },
  {
    href: '/perfil/email',
    icon: Mail,
    title: 'Trocar email',
    description: 'Altere o email associado à sua conta.',
  },
  {
    href: '/perfil/senha',
    icon: KeyRound,
    title: 'Redefinir senha',
    description: 'Defina uma nova senha de acesso.',
  },
];

export default function PerfilPage() {
  const router = useRouter();
  const { user, profile, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
        <Navbar />
        <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-8 md:px-6 md:py-12">
          <ProfileSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/50 to-white">
      <Navbar />

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-8 md:px-6 md:py-12">
        {/* Profile header */}
        <Card className="p-6 mb-8 border-2 border-brand-100">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500 text-white text-2xl font-bold shadow-lg shadow-brand-500/30">
              {profile?.full_name?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">
                {profile?.full_name ?? 'Usuário'}
              </h1>
              <p className="text-gray-500">{profile?.email}</p>
              {profile?.role === 'usuario_autorizado' && (
                <span className="inline-flex items-center gap-1 mt-1 rounded-full bg-brand-100 px-3 py-0.5 text-xs font-medium text-brand-700">
                  <Sparkles className="h-3 w-3" />
                  Usuário Autorizado
                </span>
              )}
            </div>
            <Button
              variant="outline"
              className="border-brand-200 text-brand-600 hover:bg-brand-50"
              onClick={() => signOut()}
            >
              Sair
            </Button>
          </div>
        </Card>

        {/* Account settings */}
        <h2 className="text-xl font-bold text-gray-900 mb-4">Configurações da conta</h2>
        <div className="space-y-3">
          {configOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Link key={option.href} href={option.href} className="block">
                <Card className="p-4 border-2 border-brand-100 flex items-center justify-between transition-colors hover:border-brand-300 hover:bg-brand-50">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{option.title}</p>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-brand-400" />
                </Card>
              </Link>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
