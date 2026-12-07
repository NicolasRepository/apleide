import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Mocks de autenticação do Supabase. Resolvem promessas por padrão para que os
// `await` do handler de submit completem; cada teste sobrescreve quando precisa.
const verifyOtp = vi.fn();
const updateUser = vi.fn();

// get() do useSearchParams é controlado por teste (null = sem token na URL).
let searchParamGet: (key: string) => string | null = () => null;

vi.mock('@/components/site/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: (key: string) => searchParamGet(key) }),
}));
vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: {
      verifyOtp: (...args: unknown[]) => verifyOtp(...args),
      updateUser: (...args: unknown[]) => updateUser(...args),
    },
  },
}));

// traduzirErroAuth NÃO é mockado: usamos a tradução real para validar o pt-BR.
import RedefinirSenhaPage from './page';

/**
 * O componente de OTP (pacote input-otp) renderiza um único <input> real que
 * recebe o id "code" repassado pela página e dispara onChange com o valor
 * completo. Preenchemos o código disparando um change nativo nesse input.
 */
function preencherCodigo(valor: string) {
  const otpInput = screen.getByLabelText('Código de verificação') as HTMLInputElement;
  fireEvent.change(otpInput, { target: { value: valor } });
}

function preencher(label: string, valor: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: valor } });
}

beforeEach(() => {
  verifyOtp.mockReset();
  updateUser.mockReset();
  verifyOtp.mockResolvedValue({ error: null });
  updateUser.mockResolvedValue({ error: null });
  searchParamGet = () => null;
});

describe('Página /redefinir-senha', () => {
  it('renderiza email, código, nova senha e confirmação sem token na URL', () => {
    render(<RedefinirSenhaPage />);

    expect(screen.getByRole('heading', { name: /Definir nova senha/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Código de verificação')).toBeInTheDocument();
    expect(screen.getByLabelText('Nova senha')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirmar nova senha')).toBeInTheDocument();
  });

  it('submissão válida chama verifyOtp(type:email) e depois updateUser', async () => {
    render(<RedefinirSenhaPage />);

    preencher('Email', 'maria@example.com');
    preencherCodigo('12345678');
    preencher('Nova senha', 'novaSenha1');
    preencher('Confirmar nova senha', 'novaSenha1');

    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    await waitFor(() => expect(verifyOtp).toHaveBeenCalledTimes(1));

    expect(verifyOtp).toHaveBeenCalledWith({
      email: 'maria@example.com',
      token: '12345678',
      type: 'email',
    });

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ password: 'novaSenha1' }));

    // updateUser só pode rodar depois do verifyOtp bem-sucedido.
    expect(verifyOtp.mock.invocationCallOrder[0]).toBeLessThan(
      updateUser.mock.invocationCallOrder[0]
    );

    // Confirmação de sucesso em português.
    expect(
      await screen.findByText(/Senha redefinida com sucesso/i)
    ).toBeInTheDocument();
  });

  it('código inválido/expirado mostra erro em português e não chama updateUser', async () => {
    verifyOtp.mockResolvedValue({ error: { message: 'Token has expired or is invalid' } });

    render(<RedefinirSenhaPage />);

    preencher('Email', 'maria@example.com');
    preencherCodigo('12345678');
    preencher('Nova senha', 'novaSenha1');
    preencher('Confirmar nova senha', 'novaSenha1');

    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    await waitFor(() => expect(verifyOtp).toHaveBeenCalledTimes(1));

    expect(
      await screen.findByText('Código inválido ou expirado. Solicite um novo código.')
    ).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('código com menos de 8 dígitos curto-circuita antes de qualquer chamada Supabase', () => {
    render(<RedefinirSenhaPage />);

    preencher('Email', 'maria@example.com');
    preencherCodigo('12345');
    preencher('Nova senha', 'novaSenha1');
    preencher('Confirmar nova senha', 'novaSenha1');

    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    expect(screen.getByText('Digite o código de 8 dígitos enviado para o seu email')).toBeInTheDocument();
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('senhas diferentes curto-circuitam antes de chamar o Supabase', () => {
    render(<RedefinirSenhaPage />);

    preencher('Email', 'maria@example.com');
    preencherCodigo('12345678');
    preencher('Nova senha', 'novaSenha1');
    preencher('Confirmar nova senha', 'outraSenha2');

    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    expect(screen.getByText('As senhas não coincidem')).toBeInTheDocument();
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(updateUser).not.toHaveBeenCalled();
  });
});
