import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('@/components/site/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));

import PrivacidadePage from './page';

describe('Página /privacidade', () => {
  it('renderiza o título Política de Privacidade', () => {
    render(<PrivacidadePage />);
    expect(screen.getByRole('heading', { name: /Política de Privacidade/i })).toBeInTheDocument();
    // "LGPD" aparece em vários parágrafos; miramos no heading único da seção.
    expect(screen.getByRole('heading', { name: /LGPD/i })).toBeInTheDocument();
  });
});
