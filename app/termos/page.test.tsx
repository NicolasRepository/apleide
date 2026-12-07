import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import TermosPage from './page';

describe('Página /termos', () => {
  it('renderiza o título Termos de Uso', () => {
    render(<TermosPage />);
    expect(screen.getByRole('heading', { name: /Termos de Uso/i })).toBeInTheDocument();
    expect(screen.getByText(/Aceitação dos termos/i)).toBeInTheDocument();
  });
});
