import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const authState: { user: unknown; profile: unknown; loading: boolean } = {
  user: null,
  profile: null,
  loading: false,
};
const push = vi.fn();

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, profile: authState.profile, loading: authState.loading }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => Promise.resolve({ data: [] }),
      }),
    }),
  },
}));

import ConteudoPage from './page';

beforeEach(() => {
  authState.user = null;
  authState.profile = null;
  authState.loading = false;
  push.mockClear();
});

describe('Página /conteudo', () => {
  it('redireciona para / quando o usuário não é autorizado', () => {
    authState.user = { id: 'u1' };
    authState.profile = { role: 'usuario_comum' };
    render(<ConteudoPage />);
    expect(push).toHaveBeenCalledWith('/');
  });

  it('renderiza o formulário de criação de conteúdo para usuário autorizado', () => {
    authState.user = { id: 'prof-1' };
    authState.profile = { role: 'usuario_autorizado' };
    render(<ConteudoPage />);
    expect(screen.getByRole('heading', { name: /Criação de Conteúdo/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Letra de Música/i })).toBeInTheDocument();
  });
});
