'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import { traduzirErroAuth } from '@/lib/supabase/auth-errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Navbar } from '@/components/site/Navbar';
import { Lock, ArrowRight, AlertCircle, Check, ArrowLeft, Eye, EyeOff } from 'lucide-react';

export default function RedefinirSenhaPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  useEffect(() => {
    let mounted = true;

    // Esta página só deve liberar o formulário para quem chegou pelo link de
    // recuperação. O SDK (detectSessionInUrl) lê o token do hash da URL e
    // dispara o evento PASSWORD_RECOVERY. Liberamos APENAS nesse evento: uma
    // sessão comum (usuário já logado) NÃO deve desbloquear o formulário, para
    // que a tela continue sendo exclusiva do fluxo de recuperação e para que
    // links inválidos/expirados caiam no estado "Link inválido ou expirado".
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setHasRecoverySession(true);
        setChecking(false);
      }
    });

    // Se o evento PASSWORD_RECOVERY não chegar em um curto intervalo (link
    // ausente, inválido ou expirado), encerramos a verificação e mostramos o
    // estado de link inválido. Não checamos getSession(): uma sessão comum não
    // caracteriza um contexto de recuperação.
    const timeout = window.setTimeout(() => {
      if (mounted) setChecking(false);
    }, 2000);

    return () => {
      mounted = false;
      window.clearTimeout(timeout);
      data.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    setSubmitting(true);

    const { error: authError } = await supabase.auth.updateUser({ password });
    if (authError) {
      setError(traduzirErroAuth(authError.message));
      setSubmitting(false);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    setSuccess(true);
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50 to-white">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-2 border-brand-100 shadow-xl shadow-brand-500/10">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
              <Lock className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-bold">Definir nova senha</CardTitle>
            <CardDescription>Escolha uma nova senha para a sua conta</CardDescription>
          </CardHeader>
          <CardContent>
            {checking ? (
              <p className="text-center text-sm text-gray-500 py-4">Carregando...</p>
            ) : success ? (
              <div className="space-y-6">
                <div className="flex items-start gap-2 rounded-lg bg-green-50 border-2 border-green-200 px-4 py-3 text-sm text-green-700">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Senha redefinida com sucesso! Agora você já pode fazer login.</span>
                </div>
                <Link href="/login" className="block">
                  <Button className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30">
                    Ir para o login
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : !hasRecoverySession ? (
              <div className="space-y-6">
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Link inválido ou expirado. Solicite um novo link de redefinição de senha.
                  </span>
                </div>
                <Link href="/recuperar-senha" className="block">
                  <Button className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30">
                    Solicitar novo link
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="flex items-center gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {error}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="password">Nova senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Mínimo 6 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10 border-brand-200 focus:border-brand-400"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="confirmPassword"
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Repita a senha"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-10 pr-10 border-brand-200 focus:border-brand-400"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        aria-label={showConfirm ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
                  >
                    {submitting ? 'Salvando...' : 'Redefinir senha'}
                    {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
                  </Button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-6">
                  <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700">
                    <ArrowLeft className="h-4 w-4" />
                    Voltar ao login
                  </Link>
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
