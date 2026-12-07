import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';

let authChangeCb: ((event: string) => void) | null = null;

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (cb: (event: string) => void) => {
        authChangeCb = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      updateUser: vi.fn(),
    },
  },
}));

import RedefinirSenhaPage from './page';

describe('Página /redefinir-senha', () => {
  it('mostra o título e libera o formulário no evento PASSWORD_RECOVERY', () => {
    render(<RedefinirSenhaPage />);
    expect(screen.getByRole('heading', { name: /Definir nova senha/i })).toBeInTheDocument();

    // Dispara o evento de recuperação: o formulário de nova senha deve aparecer.
    act(() => {
      authChangeCb?.('PASSWORD_RECOVERY');
    });

    expect(screen.getByLabelText('Nova senha')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmar nova senha')).toBeInTheDocument();
  });
});
