import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Navbar/Footer dependem de useAuth e de next/image (logo.png). Como são
// compartilhados e já cobertos indiretamente, mockamos com stubs simples para
// que cada teste de página foque no conteúdo próprio da página.
vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import SobrePage from './page';

describe('Página /sobre', () => {
  it('renderiza o título e a missão', () => {
    render(<SobrePage />);
    expect(screen.getByRole('heading', { name: /Sobre o/i })).toBeInTheDocument();
    expect(screen.getByText(/Nossa Missão/i)).toBeInTheDocument();
    expect(screen.getByText(/Recursos Principais/i)).toBeInTheDocument();
  });
});
