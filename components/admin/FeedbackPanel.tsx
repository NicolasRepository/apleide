'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

type FeedbackCategory = 'reclamacao' | 'sugestao' | 'bug';
type FeedbackStatus = 'novo' | 'lido' | 'resolvido';

interface Feedback {
  id: string;
  user_id: string;
  submitter_name: string | null;
  submitter_email: string | null;
  category: FeedbackCategory;
  title: string;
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

// 'todos' mostra tudo; os demais valores filtram por status.
type StatusFilter = 'todos' | FeedbackStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'novo', label: 'Novo' },
  { value: 'lido', label: 'Lido' },
  { value: 'resolvido', label: 'Resolvido' },
];

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('pt-BR');
}

export function FeedbackPanel() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Filtro client-side sobre a lista já carregada: a lista admin é pequena,
  // vem inteira num único GET e a rota não aceita query params, então filtrar
  // no cliente mantém a UI instantânea sem mexer no contrato da API.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  // A sessão viaja em cookie; credentials 'same-origin' envia o cookie e o
  // servidor valida sessão e papel (getRequestProfile) antes de responder.
  const loadFeedbacks = useCallback(async () => {
    const res = await fetch('/api/admin/feedback', { credentials: 'same-origin' });
    const data = await res.json();
    if (res.ok) setFeedbacks(data.feedbacks);
    else toast.error(data.error ?? 'Erro ao carregar os feedbacks');
  }, []);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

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

  const visibleFeedbacks = useMemo(
    () =>
      statusFilter === 'todos'
        ? feedbacks
        : feedbacks.filter((f) => f.status === statusFilter),
    [feedbacks, statusFilter]
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold">Feedbacks</h2>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <Label htmlFor="feedback-status-filter" className="text-sm text-muted-foreground">
            Filtrar por status
          </Label>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger id="feedback-status-filter" className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {visibleFeedbacks.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">
          Nenhum feedback para exibir.
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleFeedbacks.map((f) => (
            <Card key={f.id} className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  {/* Título renderizado como filho React (escapado). NUNCA
                      usar dangerouslySetInnerHTML aqui. */}
                  <h3 className="text-lg font-bold leading-snug break-words">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {CATEGORY_LABELS[f.category] ?? f.category}
                  </p>
                </div>
                <Badge variant={STATUS_VARIANT[f.status]} className="w-fit">
                  {STATUS_LABELS[f.status] ?? f.status}
                </Badge>
              </div>

              {/* Mensagem renderizada como filho React: o React escapa o texto.
                  NUNCA usar dangerouslySetInnerHTML aqui. */}
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                {f.message}
              </p>

              <div className="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
                <span>Enviado por: {f.submitter_name ?? f.submitter_email ?? '-'}</span>
                <span>E-mail: {f.submitter_email ?? '-'}</span>
                <span>Data: {formatDate(f.created_at)}</span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground">Status</Label>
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
                </div>
                {f.attachment_path && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busyId === f.id}
                    onClick={() => handleDownload(f.id)}
                  >
                    Baixar anexo
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
