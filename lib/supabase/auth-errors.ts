/**
 * Mapeia mensagens de erro do Supabase Auth (em inglês) para pt-BR.
 *
 * O SDK retorna authError.message em inglês. As telas de conta exibem esse
 * texto direto no UI, que é todo em português. Esta função traduz os casos
 * mais comuns (mesma abordagem do login, que já mapeia 'Invalid login
 * credentials') e mantém um fallback genérico para o resto.
 */
export function traduzirErroAuth(message: string | undefined | null): string {
  if (!message) return 'Ocorreu um erro. Tente novamente.';

  const normalized = message.toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return 'Email ou senha incorretos';
  }
  if (
    normalized.includes('password should be at least') ||
    normalized.includes('password is too short')
  ) {
    return 'A senha deve ter pelo menos 6 caracteres';
  }
  if (normalized.includes('should be different from the old password')) {
    return 'A nova senha deve ser diferente da senha atual';
  }
  if (
    normalized.includes('password is known to be weak') ||
    normalized.includes('weak password')
  ) {
    return 'Senha muito fraca. Escolha uma senha mais forte.';
  }
  if (
    normalized.includes('unable to validate email address') ||
    normalized.includes('invalid email') ||
    normalized.includes('email address') && normalized.includes('invalid')
  ) {
    return 'Email inválido';
  }
  if (
    normalized.includes('email address already') ||
    normalized.includes('already registered') ||
    normalized.includes('already been registered') ||
    normalized.includes('user already registered')
  ) {
    return 'Este email já está em uso';
  }
  if (
    normalized.includes('for security purposes') ||
    normalized.includes('rate limit') ||
    normalized.includes('too many requests')
  ) {
    return 'Muitas tentativas. Aguarde alguns instantes e tente novamente.';
  }
  if (
    normalized.includes('otp') ||
    normalized.includes('token has expired or is invalid') ||
    normalized.includes('invalid token') ||
    normalized.includes('token is invalid')
  ) {
    return 'Código inválido ou expirado. Solicite um novo código.';
  }
  if (
    normalized.includes('token has expired') ||
    normalized.includes('expired') ||
    normalized.includes('invalid or has expired')
  ) {
    return 'Link inválido ou expirado. Solicite um novo link.';
  }
  if (
    normalized.includes('session') &&
    (normalized.includes('missing') || normalized.includes('not found'))
  ) {
    return 'Sessão expirada. Faça login novamente.';
  }

  return 'Ocorreu um erro. Tente novamente.';
}
