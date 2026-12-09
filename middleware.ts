import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

// Middleware de defesa em profundidade para rotas sensíveis (/admin, /conteudo).
//
// A sessão do Supabase agora vive em cookie (@supabase/ssr). Aqui, no edge,
// construímos um client de servidor ligado aos cookies da requisição/resposta
// e chamamos supabase.auth.getUser(), que valida o token de forma
// CRIPTOGRÁFICA (não apenas a presença do cookie, como na versão anterior) e,
// quando necessário, RENOVA a sessão. Os cookies renovados são reescritos na
// resposta (padrão de middleware do @supabase/ssr), para que o navegador e as
// requisições seguintes recebam o token atualizado.
//
// Fail-closed: sem usuário válido, redirecionamos para /login antes de a página
// carregar. As rotas de API continuam sendo a verificação autoritativa de
// token/papel; este middleware é uma camada adicional. NÃO usamos a service_role
// key aqui (server-only; nunca deve chegar ao edge/cliente); apenas a anon key.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }: { name: string; value: string }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request: { headers: request.headers } });
          cookiesToSet.forEach(
            ({ name, value, options }: { name: string; value: string; options: CookieOptions }) => {
              response.cookies.set(name, value, options);
            }
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Gate de conta pendente (fail-closed). Uma conta de professor que apenas
  // confirmou o próprio e-mail continua com account_status 'pendente' até um
  // administrador liberá-la. Lemos o status pelo MESMO client com a anon key
  // (nunca a service_role no edge); a policy RLS select_own_profile permite ao
  // usuário logado ler a própria linha (auth.uid() = id). Enquanto pendente,
  // bloqueamos o acesso às áreas sensíveis (/conteudo e /admin) e redirecionamos
  // para o /dashboard com um sinalizador para a UI explicar o motivo.
  const { data: profile } = await supabase
    .from('profiles')
    .select('account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.account_status === 'pendente') {
    const dashboardUrl = new URL('/dashboard', request.url);
    dashboardUrl.searchParams.set('pendente', '1');
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  // Escopo estrito: somente /admin e /conteudo. Nenhuma outra rota (home,
  // jogos, api, assets estáticos) tem o comportamento alterado.
  matcher: ['/admin/:path*', '/conteudo/:path*'],
};
