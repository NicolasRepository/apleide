'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

// Categorias aceitas pelo servidor (POST /api/feedback) e seus rótulos em pt-BR.
type Category = 'reclamacao' | 'sugestao' | 'bug';

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'reclamacao', label: 'Reclamação' },
  { value: 'sugestao', label: 'Sugestão' },
  { value: 'bug', label: 'Bug' },
];

const MAX_TITLE = 150;
const MAX_MESSAGE = 4000;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export default function FeedbackPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [category, setCategory] = useState<Category>('reclamacao');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  // Gate apenas por estar logado (aluno ou professor; não depende de papel):
  // enquanto carrega não renderiza nada; visitante é mandado para /login.
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }
    // Validação cliente (UX/defesa); o servidor revalida por magic bytes.
    if (selected.size > MAX_FILE_BYTES) {
      toast.error('O anexo deve ter no máximo 10 MB');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (selected.type === 'image/svg+xml') {
      toast.error('SVG não é permitido como anexo');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error('Escreva um título antes de enviar');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE) {
      toast.error(`O título deve ter no máximo ${MAX_TITLE} caracteres`);
      return;
    }
    const trimmed = message.trim();
    if (!trimmed) {
      toast.error('Escreva uma mensagem antes de enviar');
      return;
    }
    if (message.length > MAX_MESSAGE) {
      toast.error(`A mensagem deve ter no máximo ${MAX_MESSAGE} caracteres`);
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('title', trimmedTitle);
    formData.append('message', message);
    if (file) formData.append('anexo', file);

    setBusy(true);
    try {
      // Não definir Content-Type manualmente: o navegador escolhe o boundary
      // multipart. credentials 'same-origin' envia o cookie de sessão e passa
      // na checagem de CSRF same-origin do servidor.
      const res = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Feedback enviado. Obrigado!');
        setCategory('reclamacao');
        setTitle('');
        setMessage('');
        setFile(null);
        (e.target as HTMLFormElement).reset();
      } else {
        toast.error(data.error ?? 'Erro ao enviar o feedback');
      }
    } catch {
      toast.error('Erro ao enviar o feedback');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main id="conteudo" className="flex-1 mx-auto max-w-2xl w-full px-4 py-12 md:px-6 md:py-16">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mb-2">
            <span className="text-brand-500">Feedback</span>
          </h1>
          <p className="text-gray-500">
            Envie uma reclamação, sugestão ou relato de bug. Sua mensagem vai direto para a equipe.
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="feedback-category">Categoria</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as Category)}
                disabled={busy}
              >
                <SelectTrigger id="feedback-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback-title">Título</Label>
              <Input
                id="feedback-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={MAX_TITLE}
                placeholder="Resumo do seu feedback"
                disabled={busy}
              />
              <p className="text-right text-xs text-gray-400">
                {title.length}/{MAX_TITLE}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback-message">Mensagem</Label>
              <Textarea
                id="feedback-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_MESSAGE}
                rows={8}
                placeholder="Descreva sua reclamação, sugestão ou bug..."
                disabled={busy}
              />
              <p className="text-right text-xs text-gray-400">
                {message.length}/{MAX_MESSAGE}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback-anexo">Anexo (opcional)</Label>
              {/* Único arquivo (sem multiple). accept é apenas uma dica de UX;
                  o servidor revalida por magic bytes e rejeita SVG. */}
              <input
                id="feedback-anexo"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/gif,image/webp"
                onChange={handleFileChange}
                disabled={busy}
                className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
              />
              <p className="text-xs text-gray-400">
                PDF ou imagem (JPEG, PNG, GIF, WEBP). Máximo 10 MB.
              </p>
              {file && (
                <p className="text-xs text-gray-500">Arquivo selecionado: {file.name}</p>
              )}
            </div>

            <Button type="submit" disabled={busy} className="w-full">
              {busy ? 'Enviando...' : 'Enviar feedback'}
            </Button>
          </form>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
