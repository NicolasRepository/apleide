'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Chave de preferência de consentimento (LGPD). A Apleide usa apenas cookies
// essenciais (ver /cookies), então "Recusar" apenas registra a preferência e
// NÃO desativa nenhuma funcionalidade do site.
const STORAGE_KEY = 'apleide-cookie-consent';

export function CookieConsent() {
  // Começa oculto para não piscar no SSR; a decisão de exibir é tomada
  // somente depois da montagem no cliente (onde o localStorage existe).
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setVisible(true);
      }
    } catch {
      // Ambientes sem localStorage (ou com acesso bloqueado): não exibe o
      // banner para não quebrar a navegação.
    }
  }, []);

  function persist(choice: 'aceito' | 'recusado') {
    try {
      window.localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Se não for possível persistir, apenas esconde nesta sessão.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-brand-100 bg-white/95 px-4 py-4 shadow-[0_-4px_24px_-12px_rgba(255,102,0,0.25)] backdrop-blur-md safe-area-padding"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:px-2">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-gray-600">
            Usamos apenas cookies essenciais para manter você conectado e garantir o
            funcionamento do site. Não usamos cookies de rastreamento ou publicidade.
            Saiba mais na{' '}
            <Link href="/cookies" className="font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700">
              Política de Cookies
            </Link>{' '}
            e na{' '}
            <Link href="/privacidade" className="font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700">
              Política de Privacidade
            </Link>
            . Recusar registra sua preferência, mas não afeta os cookies essenciais.
          </p>
        </div>
        <div className="flex shrink-0 gap-2 md:self-center">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-brand-200 text-brand-600 hover:bg-brand-50"
            onClick={() => persist('recusado')}
          >
            Recusar
          </Button>
          <Button
            size="sm"
            className="rounded-full bg-brand-500 text-white hover:bg-brand-600"
            onClick={() => persist('aceito')}
          >
            Aceitar
          </Button>
        </div>
      </div>
    </div>
  );
}
