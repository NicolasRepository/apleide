import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Middleware de defesa em profundidade para rotas sensíveis.
//
// Contexto: a sessão do Supabase é guardada no navegador e enviada como
// Authorization: Bearer para as rotas de API, que verificam o token e o papel
// de forma autoritativa (lib/supabase/auth-helpers.ts e as rotas admin via
// service_role). As páginas /admin e /conteudo também fazem checagem de papel
// no cliente. Este middleware adiciona uma CAMADA EXTRA no edge: bloqueia
// (fail-closed) o acesso a essas rotas quando não há sequer um cookie de
// sessão do Supabase, redirecionando para /login antes de a página carregar.
//
// NOTE (residual): a verificação criptográfica completa do token no edge faz
// parte do trabalho adiado com @supabase/ssr (que não pôde ser instalado neste
// ambiente). Aqui apenas confirmamos a PRESENÇA do cookie de sessão; as rotas
// de API continuam sendo a verificação autoritativa de token/papel. Este
// middleware é uma camada adicional, não o único portão. NÃO usamos a
// service_role key aqui (ela é server-only e nunca deve chegar ao edge/cliente).

// O supabase-js grava a sessão em um cookie da família `sb-<project-ref>-auth-token`
// (podendo ser fragmentado em `.0`, `.1`, ...). Detectamos por prefixo/sufixo
// em vez de fixar o project-ref, para não acoplar ao ambiente.
function hasSupabaseSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(({ name, value }) => {
    if (!value) return false;
    const base = name.replace(/\.\d+$/, '');
    return base.startsWith('sb-') && base.endsWith('-auth-token');
  });
}

export function middleware(request: NextRequest) {
  if (hasSupabaseSessionCookie(request)) {
    return NextResponse.next();
  }

  const loginUrl = new URL('/login', request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Escopo estrito: somente /admin e /conteudo. Nenhuma outra rota (home,
  // jogos, api, assets estáticos) tem o comportamento alterado.
  matcher: ['/admin/:path*', '/conteudo/:path*'],
};
