import { NextResponse } from 'next/server';

// Endereço fixo do dono do site que revisa e aprova as contas de professor.
// É o mesmo valor exibido na página de cadastro. Fica no SERVIDOR; o cliente
// apenas dispara a requisição, sem conhecer destinatário, remetente ou chave.
const ADMIN_EMAIL = 'nicolasalmeidafaria@gmail.com';

// Notifica o dono do site, por e-mail transacional via Brevo, que uma conta de
// professor acabou de ser criada e está aguardando aprovação. Antes desta rota
// a página de cadastro prometia um e-mail que nunca era enviado; aqui o envio
// acontece de fato, no servidor, usando BREVO_API_KEY (lida só de process.env).
//
// Degradação graciosa: se a chave não estiver configurada, NÃO falhamos o
// cadastro — registramos um aviso no servidor e devolvemos 200 com um flag
// indicando que o e-mail não foi enviado, para o cliente seguir mostrando a
// tela de sucesso normalmente.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
  }

  const { email, fullName } =
    (body as { email?: unknown; fullName?: unknown }) ?? {};

  if (typeof email !== 'string' || email.trim() === '') {
    return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
  }

  const professorName =
    typeof fullName === 'string' && fullName.trim() !== '' ? fullName.trim() : 'Não informado';

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.warn(
      'BREVO_API_KEY não configurada: a notificação de novo professor não foi enviada ao administrador.'
    );
    return NextResponse.json({ sent: false, reason: 'email_not_configured' });
  }

  // Remetente: usa um endereço dedicado se configurado, senão o próprio
  // endereço do administrador. Ambos vêm do servidor, nunca do cliente.
  const senderEmail = process.env.BREVO_SENDER_EMAIL || ADMIN_EMAIL;

  const safeName = escapeHtml(professorName);
  const safeEmail = escapeHtml(email.trim());

  const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<body>
<h2>Novo cadastro de professor aguardando aprovação</h2>
<p>Uma nova conta de professor foi criada no Apleide e está pendente de aprovação.</p>
<ul>
<li><strong>Nome:</strong> ${safeName}</li>
<li><strong>E-mail:</strong> ${safeEmail}</li>
</ul>
<p>Acesse o painel de administração para revisar e liberar o acesso dessa conta.</p>
</body>
</html>`;

  const textContent = [
    'Novo cadastro de professor aguardando aprovação no Apleide.',
    `Nome: ${professorName}`,
    `E-mail: ${email.trim()}`,
    'Acesse o painel de administração para revisar e liberar o acesso dessa conta.',
  ].join('\n');

  let providerResponse: Response;
  try {
    providerResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Apleide', email: senderEmail },
        to: [{ email: ADMIN_EMAIL }],
        subject: 'Novo cadastro de professor aguardando aprovação - Apleide',
        htmlContent,
        textContent,
      }),
    });
  } catch (err) {
    console.error('Falha ao enviar a notificação de professor via Brevo:', err);
    return NextResponse.json({ sent: false, reason: 'provider_error' }, { status: 502 });
  }

  if (!providerResponse.ok) {
    console.error(
      `Brevo respondeu com status ${providerResponse.status} ao enviar a notificação de professor.`
    );
    return NextResponse.json({ sent: false, reason: 'provider_error' }, { status: 502 });
  }

  return NextResponse.json({ sent: true });
}

// Escapa valores controlados pelo usuário (nome e e-mail) antes de interpolar
// no HTML do e-mail, evitando injeção de marcação no conteúdo enviado.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
