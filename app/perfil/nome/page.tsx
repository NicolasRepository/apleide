'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase/client';
import { traduzirErroAuth } from '@/lib/supabase/auth-errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Navbar } from '@/components/site/Navbar';
import { User, ArrowRight, AlertCircle, Check, ArrowLeft } from 'lucide-react';

export default function AlterarNomePage() {
  const router = useRouter();
  const { user, profile, loading, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (profile?.full_name) setFullName(profile.full_name);
  }, [profile]);

  if (loading || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const trimmed = fullName.trim();
    if (trimmed.length === 0) {
      setError('Informe um nome válido');
      return;
    }

    setSubmitting(true);

    // Fonte única da verdade: gravamos o nome apenas em auth.users (metadata).
    // O trigger sync_profile_from_auth_user (migration de configurações de
    // conta) propaga full_name para public.profiles após o UPDATE, então não
    // escrevemos em profiles pelo cliente para evitar dois gravadores do mesmo
    // campo (e divergência de origem do valor).
    const { error: authError } = await supabase.auth.updateUser({
      data: { full_name: trimmed },
    });
    if (authError) {
      setError(traduzirErroAuth(authError.message));
      setSubmitting(false);
      return;
    }

    // O trigger roda no banco logo após o UPDATE em auth.users. Esperamos um
    // instante antes de recarregar o perfil para que o refresh já reflita o
    // valor sincronizado em profiles.
    await new Promise((resolve) => setTimeout(resolve, 400));
    await refreshProfile();
    setSuccess(true);
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50 to-white">
      <Navbar />

      <div id="conteudo" className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-2 border-brand-100 shadow-xl shadow-brand-500/10">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
              <User className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-bold">Alterar nome</CardTitle>
            <CardDescription>Atualize o nome exibido no seu perfil</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 border-2 border-green-200 px-4 py-3 text-sm text-green-700">
                  <Check className="h-4 w-4 shrink-0" />
                  Nome atualizado com sucesso!
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="name">Nome completo</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Seu nome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10 border-brand-200 focus:border-brand-400"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
              >
                {submitting ? 'Salvando...' : 'Salvar alterações'}
                {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              <Link href="/perfil" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700">
                <ArrowLeft className="h-4 w-4" />
                Voltar ao perfil
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
