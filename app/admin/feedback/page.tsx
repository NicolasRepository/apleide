'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { isAdmin } from '@/lib/types';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { toast } from 'sonner';

type FeedbackCategory = 'reclamacao' | 'sugestao' | 'bug';
type FeedbackStatus = 'novo' | 'lido' | 'resolvido';

interface Feedback {
  id: string;
  user_id: string;
  submitter_name: string | null;
  submitter_email: string | null;
  category: FeedbackCategory;
  message: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  status: FeedbackStatus;
  created_at: string;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  reclamacao: 'Reclamação',
  sugestao: 'Sugestão',
  bug: 'Bug',
};

const STATUSES: { value: FeedbackStatus; label: string }[] = [
  { value: 'novo', label: 'Novo' },
  { value: 'lido', label: 'Lido' },
  { value: 'resolvido', label: 'Resolvido' },
];

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  novo: 'Novo',
  lido: 'Lido',
  resolvido: 'Resolvido',
};

const STATUS_VARIANT: Record<FeedbackStatus, 'default' | 'secondary' | 'outline'> = {
  novo: 'default',
  lido: 'secondary',
  resolvido: 'outline',
};

export default function AdminFeedbackPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin(profile?.role))) {
      router.push('/');
    }
  }, [user, profile, loading, router]);

  // A sessão viaja em cookie; credentials 'same-origin' envia o cookie e o
  // servidor valida sessão e papel (getRequestProfile) antes de responder.
  const loadFeedbacks = useCallback(async () => {
    const res = await fetch('/api/admin/feedback', { credentials: 'same-origin' });
    const data = await res.json();
    if (res.ok) setFeedbacks(data.feedbacks);
    else toast.error(data.error ?? 'Erro ao carregar os feedbacks');
  }, []);

  useEffect(() => {
    if (user && isAdmin(profile?.role)) loadFeedbacks();
  }, [user, profile, loadFeedbacks]);

  if (loading || !user || !isAdmin(profile?.role)) return null;

  const handleStatusChange = async (id: string, status: FeedbackStatus) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/feedback/${id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok) {
      toast.success('Status atualizado');
      setFeedbacks((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
    } else {
      toast.error(data.error ?? 'Erro ao atualizar o status');
    }
  };

  // Busca a URL assinada (disposição de download) e abre numa nova aba. Como a
  // API assina com disposition=attachment, o navegador baixa em vez de renderizar
  // (um PDF não é exibido inline, evitando execução de scripts embutidos).
  const handleDownload = async (id: string) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/feedback/${id}/anexo`, {
      credentials: 'same-origin',
    });
    const data = await res.json();
    setBusyId(null);
    if (res.ok && data.url) {
      window.open(data.url, '_blank');
    } else {
      toast.error(data.error ?? 'Erro ao obter o anexo');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-6">Feedbacks</h1>
        <Card className="p-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Enviado por</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Mensagem</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Anexo</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedbacks.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>{f.submitter_name ?? f.submitter_email ?? '-'}</TableCell>
                  <TableCell>{f.submitter_email ?? '-'}</TableCell>
                  <TableCell>{CATEGORY_LABELS[f.category] ?? f.category}</TableCell>
                  <TableCell className="max-w-md whitespace-pre-wrap break-words">
                    {/* Renderiza como filho React: o React escapa o texto.
                        NUNCA usar dangerouslySetInnerHTML aqui. */}
                    {f.message}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[f.status]}>
                      {STATUS_LABELS[f.status] ?? f.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {f.attachment_path ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === f.id}
                        onClick={() => handleDownload(f.id)}
                      >
                        Baixar anexo
                      </Button>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={f.status}
                      onValueChange={(v) => handleStatusChange(f.id, v as FeedbackStatus)}
                      disabled={busyId === f.id}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
