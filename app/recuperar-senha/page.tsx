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

export default function RecuperarSenhaPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.push('/dashboard');
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    // Dispara o OTP de recuperação (código de 6 dígitos) em vez de um link PKCE.
    //
    // O cliente do navegador usa flowType 'pkce' globalmente, então
    // resetPasswordForEmail gera um magic link PKCE (token=pkce_...&type=recovery)
    // e NÃO preenche o {{ .Token }} de 6 dígitos do template de e-mail. O
    // endpoint de OTP (signInWithOtp) não participa da troca de código PKCE:
    // ele emite um código numérico que preenche {{ .Token }} e é verificado na
    // página /redefinir-senha com verifyOtp({ type: 'email' }).
    //
    // NÃO passamos emailRedirectTo: esse parâmetro estimula o Supabase a incluir
    // um {{ .ConfirmationURL }} (magic link que autentica o usuário ao clicar) no
    // e-mail, exatamente o que a Opção C proíbe para recuperação de senha. Sem
    // ele, o disparo favorece um e-mail apenas com o código {{ .Token }}, que o
    // usuário digita manualmente em /redefinir-senha.
    //
    // shouldCreateUser: false garante que isto se comporte como recuperação de
    // um usuário existente e não possa ser abusado para criar contas nem para
    // enumerar e-mails (a mensagem de sucesso é genérica de qualquer forma).
    const { error: resetError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
      },
    });

    if (resetError) {
      setError(traduzirErroAuth(resetError.message));
      setSubmitting(false);
      return;
    }

    setSent(true);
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
            <CardTitle className="text-2xl font-bold">Recuperar senha</CardTitle>
            <CardDescription>Enviaremos um código para você redefinir sua senha</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {sent && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-lg bg-green-50 border-2 border-green-200 px-4 py-3 text-sm text-green-700">
                    <Check className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>Se o email existir, enviamos um código para redefinir a senha.</span>
                  </div>
                  <Link
                    href={`/redefinir-senha${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ''}`}
                    className="block"
                  >
                    <Button
                      type="button"
                      className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
                    >
                      Já tenho um código
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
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
                  A entrega do email depende da configuração de SMTP/Brevo feita no projeto
                  Supabase, fora do aplicativo.
                </span>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
              >
                {submitting ? 'Enviando...' : 'Enviar código'}
                {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700">
                <ArrowLeft className="h-4 w-4" />
                Voltar ao login
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
