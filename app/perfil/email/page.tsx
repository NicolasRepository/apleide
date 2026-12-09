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
import { Mail, ArrowRight, AlertCircle, Check, ArrowLeft, Info } from 'lucide-react';

export default function TrocarEmailPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSubmitting(true);

    const { error: authError } = await supabase.auth.updateUser({ email: email.trim() });
    if (authError) {
      setError(traduzirErroAuth(authError.message));
      setSubmitting(false);
      return;
    }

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
              <Mail className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-bold">Trocar email</CardTitle>
            <CardDescription>Altere o email associado à sua conta</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-xs text-gray-500">
              Email atual: <span className="font-medium text-gray-700">{profile?.email}</span>
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-lg bg-green-50 border-2 border-green-200 px-4 py-3 text-sm text-green-700">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Enviamos um link de confirmação para o email atual e para o novo endereço. Por
                    segurança, a troca só será aplicada depois que você confirmar pelos dois emails.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Novo email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="novo@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 border-brand-200 focus:border-brand-400"
                    required
                  />
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-brand-50 border-2 border-brand-100 px-4 py-3 text-xs text-gray-600">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-brand-500" />
                <span>
                  A entrega do email de confirmação depende da configuração de SMTP/Brevo feita no
                  projeto Supabase, fora do aplicativo.
                </span>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
              >
                {submitting ? 'Enviando...' : 'Enviar confirmação'}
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
