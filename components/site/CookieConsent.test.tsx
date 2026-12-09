import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CookieConsent } from './CookieConsent';

// next/link renderiza um <a> normal em jsdom; não precisa de mock.

const STORAGE_KEY = 'apleide-cookie-consent';

describe('CookieConsent — banner de consentimento LGPD', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('exibe o banner quando não há preferência salva', () => {
    render(<CookieConsent />);
    expect(screen.getByRole('region', { name: /aviso de cookies/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aceitar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recusar' })).toBeInTheDocument();
  });

  it('linka para as políticas de cookies e de privacidade', () => {
    render(<CookieConsent />);
    expect(screen.getByRole('link', { name: /política de cookies/i })).toHaveAttribute('href', '/cookies');
    expect(screen.getByRole('link', { name: /política de privacidade/i })).toHaveAttribute('href', '/privacidade');
  });

  it('clicar em "Aceitar" oculta o banner e persiste a escolha', () => {
    render(<CookieConsent />);
    fireEvent.click(screen.getByRole('button', { name: 'Aceitar' }));
    expect(screen.queryByRole('region', { name: /aviso de cookies/i })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('aceito');
  });

  it('clicar em "Recusar" oculta o banner e persiste a preferência', () => {
    render(<CookieConsent />);
    fireEvent.click(screen.getByRole('button', { name: 'Recusar' }));
    expect(screen.queryByRole('region', { name: /aviso de cookies/i })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('recusado');
  });

  it('não exibe nada quando já existe preferência salva', () => {
    window.localStorage.setItem(STORAGE_KEY, 'aceito');
    render(<CookieConsent />);
    expect(screen.queryByRole('region', { name: /aviso de cookies/i })).not.toBeInTheDocument();
  });
});
