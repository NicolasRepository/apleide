import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import CookiesPage from './page';

describe('Página /cookies', () => {
  it('renderiza o título Política de Cookies', () => {
    render(<CookiesPage />);
    expect(screen.getByRole('heading', { name: /Política de Cookies/i })).toBeInTheDocument();
    expect(screen.getByText(/O que são cookies/i)).toBeInTheDocument();
  });
});
