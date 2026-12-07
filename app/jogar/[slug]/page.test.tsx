import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const gameState: { game: unknown; loading: boolean } = { game: null, loading: true };

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ slug: 'forca' }),
}));
vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));
vi.mock('@/hooks/use-games', () => ({
  useGameBySlug: () => ({ game: gameState.game, loading: gameState.loading }),
}));
vi.mock('@/lib/game-registry', () => ({
  getGameComponent: () => (props: { game: { title: string } }) => (
    <div data-testid="game">{props.game.title}</div>
  ),
}));
vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 't' } } })) } },
}));

import PlayGamePage from './page';

beforeEach(() => {
  gameState.game = null;
  gameState.loading = true;
});

describe('Página /jogar/[slug]', () => {
  it('mostra o skeleton de carregamento enquanto o jogo carrega', () => {
    gameState.loading = true;
    const { container } = render(<PlayGamePage />);
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
  });

  it('mostra "Jogo não encontrado" quando o jogo não existe', () => {
    gameState.loading = false;
    gameState.game = null;
    render(<PlayGamePage />);
    expect(screen.getByRole('heading', { name: /Jogo não encontrado/i })).toBeInTheDocument();
  });

  it('monta o componente do jogo quando carregado', () => {
    gameState.loading = false;
    gameState.game = { game_type: 'forca', title: 'Jogo da Forca' };
    render(<PlayGamePage />);
    expect(screen.getByTestId('game')).toHaveTextContent('Jogo da Forca');
  });
});
