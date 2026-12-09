import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { GameRecord } from '@/lib/types';

const authState: { profile: Record<string, unknown> } = {
  profile: { full_name: 'Maria Silva', role: 'usuario_comum' },
};

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ profile: authState.profile, loading: false }),
}));
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import { DashboardClient } from './DashboardClient';

const games: GameRecord[] = [
  {
    id: 'g1',
    title: 'Jogo da Forca',
    slug: 'forca',
    description: 'Adivinhe a palavra',
    subject_id: null,
    category: 'Português',
    game_type: 'forca',
    thumbnail: null,
    created_at: '2026-01-01',
  },
];

describe('DashboardClient', () => {
  beforeEach(() => {
    authState.profile = { full_name: 'Maria Silva', role: 'usuario_comum' };
  });

  it('mostra o skeleton enquanto carrega', () => {
    const { container } = render(
      <DashboardClient games={[]} songsCount={0} lotoWordsCount={0} dataLoading />
    );
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
  });

  it('saúda o usuário e lista os jogos quando carregado', () => {
    render(<DashboardClient games={games} songsCount={3} lotoWordsCount={5} />);
    expect(screen.getByText(/Maria/)).toBeInTheDocument();
    expect(screen.getByText('Jogo da Forca')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Jogo da Forca/i });
    expect(link).toHaveAttribute('href', '/jogar/forca');
  });

  it('mostra o estado de erro quando loadError é verdadeiro', () => {
    render(<DashboardClient games={[]} songsCount={0} lotoWordsCount={0} loadError />);
    expect(screen.getByText(/Não foi possível carregar os jogos/i)).toBeInTheDocument();
  });

  it('não mostra o aviso de pendência para conta ativa', () => {
    render(<DashboardClient games={games} songsCount={0} lotoWordsCount={0} />);
    expect(screen.queryByText(/pendente de aprovação/i)).not.toBeInTheDocument();
  });

  it('mostra o aviso de pendência quando a conta está pendente', () => {
    authState.profile = { full_name: 'Maria Silva', role: 'usuario_comum', account_status: 'pendente' };
    render(<DashboardClient games={games} songsCount={0} lotoWordsCount={0} />);
    expect(screen.getByText(/pendente/i)).toBeInTheDocument();
    expect(screen.getByText(/administrador/i)).toBeInTheDocument();
  });
});
