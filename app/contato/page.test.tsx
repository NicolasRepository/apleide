import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import ContatoPage from './page';

describe('Página /contato', () => {
  it('renderiza o título e o e-mail de contato', () => {
    render(<ContatoPage />);
    expect(screen.getByRole('heading', { name: 'Contato' })).toBeInTheDocument();
    expect(screen.getByText(/nicolasalmeidafaria@gmail.com/)).toBeInTheDocument();
  });
});
