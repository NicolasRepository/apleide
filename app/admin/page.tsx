'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { isAdmin, isPending, type AccountStatus, type UserRole } from '@/lib/types';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Card } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FeedbackPanel } from '@/components/admin/FeedbackPanel';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  account_status?: AccountStatus;
  requested_role?: UserRole | null;
  created_at: string;
}

const ROLES: UserRole[] = ['usuario_comum', 'usuario_autorizado', 'usuario_admin'];

export default function AdminPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin(profile?.role))) {
      router.push('/');
    }
  }, [user, profile, loading, router]);

  // A sessão viaja em cookie (@supabase/ssr). Todas as chamadas às rotas de
  // administração usam credentials 'same-origin' para enviar o cookie; o
  // servidor valida a sessão e o papel (getRequestProfile).
  const loadUsers = useCallback(async () => {
    const res = await fetch('/api/admin/users', { credentials: 'same-origin' });
    const data = await res.json();
    if (res.ok) setUsers(data.users);
    else toast.error(data.error ?? 'Erro ao carregar usuários');
  }, []);

  useEffect(() => {
    if (user && isAdmin(profile?.role)) loadUsers();
  }, [user, profile, loadUsers]);

  if (loading || !user || !isAdmin(profile?.role)) return null;

  const handleRoleChange = async (id: string, role: UserRole) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok) {
      toast.success('Role atualizada');
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    } else {
      toast.error(data.error ?? 'Erro ao atualizar role');
    }
  };

  const handlePasswordReset = async (id: string) => {
    const password = passwords[id];
    if (!password || password.length < 6) {
      toast.error('Senha deve ter ao menos 6 caracteres');
      return;
    }
    setBusyId(id);
    const res = await fetch(`/api/admin/users/${id}/password`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok) {
      toast.success('Senha atualizada');
      setPasswords((prev) => ({ ...prev, [id]: '' }));
    } else {
      toast.error(data.error ?? 'Erro ao atualizar senha');
    }
  };

  const handleApprove = async (id: string) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approve: true }),
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok) {
      toast.success('Conta de professor liberada');
      await loadUsers();
    } else {
      toast.error(data.error ?? 'Erro ao liberar conta');
    }
  };

  const handleDeleteUser = async (id: string) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok) {
      toast.success('Conta apagada');
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } else {
      toast.error(data.error ?? 'Erro ao apagar conta');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="conteudo" className="flex-1 container mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-6">Administração</h1>
        <Tabs defaultValue="usuarios">
          <TabsList>
            <TabsTrigger value="usuarios">Usuários</TabsTrigger>
            <TabsTrigger value="feedbacks">Feedbacks</TabsTrigger>
          </TabsList>
          <TabsContent value="usuarios" className="space-y-6">
            <h2 className="text-xl font-semibold">Usuários</h2>
            <Card className="p-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Nova Senha</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.full_name ?? '-'}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Select
                      value={u.role}
                      onValueChange={(v) => handleRoleChange(u.id, v as UserRole)}
                      disabled={busyId === u.id}
                    >
                      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {isPending(u) ? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Pendente
                        {u.requested_role === 'usuario_autorizado' ? ' (professor)' : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                        Ativo
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="password"
                      placeholder="••••••"
                      value={passwords[u.id] ?? ''}
                      onChange={(e) =>
                        setPasswords((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      className="w-40"
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === u.id}
                        onClick={() => handlePasswordReset(u.id)}
                      >
                        Redefinir
                      </Button>
                      {isPending(u) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === u.id}
                          onClick={() => handleApprove(u.id)}
                        >
                          Aprovar/Liberar
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busyId === u.id || u.id === user.id}
                          >
                            Apagar conta
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Apagar esta conta?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação é permanente e remove a conta de{' '}
                              <strong>{u.full_name ?? u.email}</strong> junto com todos
                              os seus dados. Como administrador, a remoção é imediata e
                              não exige confirmação por e-mail. Não é possível desfazer.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              className={buttonVariants({ variant: 'destructive' })}
                              onClick={() => handleDeleteUser(u.id)}
                            >
                              Apagar conta
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </Card>
          </TabsContent>
          <TabsContent value="feedbacks">
            <FeedbackPanel />
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
}
