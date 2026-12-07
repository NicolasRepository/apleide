import { describe, it, expect } from 'vitest';
import { traduzirErroAuth } from '@/lib/supabase/auth-errors';

describe('traduzirErroAuth', () => {
  it('devolve mensagem genérica para vazio/nulo', () => {
    expect(traduzirErroAuth(null)).toBe('Ocorreu um erro. Tente novamente.');
    expect(traduzirErroAuth(undefined)).toBe('Ocorreu um erro. Tente novamente.');
    expect(traduzirErroAuth('')).toBe('Ocorreu um erro. Tente novamente.');
  });

  it('traduz credenciais inválidas', () => {
    expect(traduzirErroAuth('Invalid login credentials')).toBe('Email ou senha incorretos');
  });

  it('traduz senha curta', () => {
    expect(traduzirErroAuth('Password should be at least 6 characters')).toBe(
      'A senha deve ter pelo menos 6 caracteres'
    );
  });

  it('traduz nova senha igual à antiga', () => {
    expect(
      traduzirErroAuth('New password should be different from the old password.')
    ).toBe('A nova senha deve ser diferente da senha atual');
  });

  it('traduz senha fraca', () => {
    expect(traduzirErroAuth('Password is known to be weak')).toBe(
      'Senha muito fraca. Escolha uma senha mais forte.'
    );
  });

  it('traduz email inválido', () => {
    expect(traduzirErroAuth('Unable to validate email address')).toBe('Email inválido');
  });

  it('traduz email já registrado', () => {
    expect(traduzirErroAuth('User already registered')).toBe('Este email já está em uso');
  });

  it('traduz limite de tentativas', () => {
    expect(traduzirErroAuth('For security purposes, you can only request this after 60 seconds')).toBe(
      'Muitas tentativas. Aguarde alguns instantes e tente novamente.'
    );
  });

  it('traduz código de recuperação inválido/expirado', () => {
    // Com o fluxo de recuperação por OTP, "Token has expired or is invalid"
    // (retornado por verifyOtp) é tratado como código inválido/expirado.
    expect(traduzirErroAuth('Token has expired or is invalid')).toBe(
      'Código inválido ou expirado. Solicite um novo código.'
    );
  });

  it('traduz link expirado (confirmação de e-mail e similares)', () => {
    // Mensagens genéricas de expiração que NÃO são do OTP continuam caindo na
    // mensagem de link (ex.: link de confirmação de e-mail).
    expect(traduzirErroAuth('Email link is invalid or has expired')).toBe(
      'Link inválido ou expirado. Solicite um novo link.'
    );
  });

  it('traduz sessão ausente', () => {
    expect(traduzirErroAuth('Auth session missing!')).toBe(
      'Sessão expirada. Faça login novamente.'
    );
  });

  it('usa fallback para mensagens desconhecidas', () => {
    expect(traduzirErroAuth('something totally unexpected')).toBe(
      'Ocorreu um erro. Tente novamente.'
    );
  });
});
