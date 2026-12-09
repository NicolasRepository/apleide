'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, type RequestedRole } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Navbar } from '@/components/site/Navbar';
import { Mail, Lock, User, ArrowRight, AlertCircle, Check, Eye, EyeOff, GraduationCap, BookOpen, MailCheck, Clock } from 'lucide-react';

export default function CadastroPage() {
  const router = useRouter();
  const { user, signUp, loading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<RequestedRole>('aluno');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ pendingProfessor: boolean } | null>(null);

  useEffect(() => {
    if (!loading && user) router.push('/dashboard');
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    setSubmitting(true);
    const { error, pendingProfessor } = await signUp(email, password, fullName, role);
    if (error) {
      setError(
        error.includes('already')
          ? 'Este email já está cadastrado'
          : error
      );
      setSubmitting(false);
    } else {
      // Cadastro de professor: avisa o administrador, pelo servidor, que uma
      // conta ficou pendente de aprovação. A falha dessa notificação nunca
      // pode travar o cadastro, então é toda capturada e ignorada para a UX.
      if (pendingProfessor) {
        try {
          await fetch('/api/cadastro/notificar-professor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, fullName }),
          });
        } catch {
          // Notificação é best-effort: ignoramos qualquer erro de rede.
        }
      }

      // Login automático foi removido: a conta precisa confirmar o e-mail
      // antes do primeiro acesso, então mostramos uma tela de sucesso em vez
      // de redirecionar para /dashboard.
      setSubmitting(false);
      setSuccess({ pendingProfessor });
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50 to-white">
        <Navbar />
        <div id="conteudo" className="flex-1 flex items-center justify-center px-4 py-12">
          <Card className="w-full max-w-md border-2 border-brand-100 shadow-xl shadow-brand-500/10">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
                <MailCheck className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl font-bold">Confirme seu e-mail</CardTitle>
              <CardDescription>Falta só um passo para começar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                Enviamos um link de confirmação para <span className="font-semibold">{email}</span>.
                Abra seu e-mail e confirme sua conta antes de fazer o primeiro acesso.
              </p>

              {success.pendingProfessor && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border-2 border-amber-200 px-4 py-3 text-sm text-amber-800">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Como você se cadastrou como <span className="font-semibold">professor</span>, sua conta
                    ficará <span className="font-semibold">pendente</span> até ser liberada por um administrador.
                    Já avisamos o responsável pelo site para analisar o seu pedido de acesso.
                  </span>
                </div>
              )}

              <Button
                asChild
                className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
              >
                <Link href="/login">
                  Ir para o login
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50 to-white">
      <Navbar />

      <div id="conteudo" className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-2 border-brand-100 shadow-xl shadow-brand-500/10">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
              <User className="h-7 w-7" />
            </div>
            <CardTitle className="text-2xl font-bold">Criar conta grátis</CardTitle>
            <CardDescription>Comece a aprender brincando hoje mesmo</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border-2 border-red-200 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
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

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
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
                <ul className="mt-1 space-y-1 text-xs text-gray-500">
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-brand-500 shrink-0" />
                    A senha deve ter no mínimo 6 caracteres
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-brand-500 shrink-0" />
                    A senha e a confirmação devem ser iguais
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar senha</Label>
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

              <div className="space-y-2">
                <Label>Tipo de conta</Label>
                <RadioGroup
                  value={role}
                  onValueChange={(value) => setRole(value as RequestedRole)}
                  className="grid grid-cols-1 gap-2"
                >
                  <label
                    htmlFor="role-aluno"
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 px-4 py-3 transition-colors ${
                      role === 'aluno'
                        ? 'border-brand-400 bg-brand-50'
                        : 'border-brand-100 hover:border-brand-200'
                    }`}
                  >
                    <RadioGroupItem value="aluno" id="role-aluno" className="mt-1 border-brand-400 text-brand-500" />
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                        <BookOpen className="h-4 w-4 text-brand-500" /> Aluno
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Acesso imediato aos jogos após confirmar o e-mail.
                      </span>
                    </span>
                  </label>

                  <label
                    htmlFor="role-professor"
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 px-4 py-3 transition-colors ${
                      role === 'professor'
                        ? 'border-brand-400 bg-brand-50'
                        : 'border-brand-100 hover:border-brand-200'
                    }`}
                  >
                    <RadioGroupItem value="professor" id="role-professor" className="mt-1 border-brand-400 text-brand-500" />
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                        <GraduationCap className="h-4 w-4 text-brand-500" /> Professor
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Recursos de professor. Precisa ser liberado por um administrador.
                      </span>
                    </span>
                  </label>
                </RadioGroup>
              </div>

              {role === 'professor' && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border-2 border-amber-200 px-4 py-3 text-sm text-amber-800">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Ao se cadastrar como professor, sua conta ficará <span className="font-semibold">pendente</span> até
                    ser liberada por um administrador. O responsável pelo site será avisado para analisar e aprovar o
                    seu acesso.
                  </span>
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/30"
              >
                {submitting ? 'Criando conta...' : 'Criar Conta Grátis'}
                {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>

            <div className="mt-6 space-y-2">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Check className="h-3.5 w-3.5 text-brand-500" /> Acesso a todos os jogos
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Check className="h-3.5 w-3.5 text-brand-500" /> Acompanhamento de progresso
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Check className="h-3.5 w-3.5 text-brand-500" /> Grátis
              </div>
            </div>

            <p className="text-center text-sm text-gray-500 mt-6">
              Já tem uma conta?{' '}
              <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
                Fazer login
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
