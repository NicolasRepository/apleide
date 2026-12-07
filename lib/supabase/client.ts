'use client';

import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

// Cliente do navegador criado com createBrowserClient do @supabase/ssr.
//
// Diferença em relação ao createClient do @supabase/supabase-js: a sessão
// passa a ser guardada em COOKIES (gerenciados pelo SDK via document.cookie)
// em vez de localStorage. Com isso, o token de acesso de longa duração deixa
// de ficar em storage acessível por JavaScript (localStorage), fechando a
// causa-raiz de exfiltração por XSS apontada na auditoria (item 03). Os cookies
// escritos pelo SDK são enviados automaticamente nas requisições same-origin,
// então as rotas de API passam a validar a sessão pelo cookie (ver
// lib/supabase/server.ts, middleware.ts e lib/supabase/auth-helpers.ts).
//
// O createBrowserClient usa, por padrão, flowType 'pkce' e detectSessionInUrl
// true. Mantemos essas opções EXPLÍCITAS para não depender do default da versão
// instalada e para preservar os demais fluxos de autenticação (login, OAuth e
// a troca de código PKCE). A recuperação de senha NÃO depende mais de ler o
// token da URL nem do evento PASSWORD_RECOVERY: agora a página
// /recuperar-senha dispara um código OTP numérico (6 dígitos) por e-mail com
// supabase.auth.signInWithOtp({ shouldCreateUser: false }) — fora da troca de
// código PKCE, para preencher o {{ .Token }} do template — e a página
// /redefinir-senha o verifica com supabase.auth.verifyOtp({ type: 'email' }).
// Assim a redefinição funciona mesmo quando o e-mail é aberto em outro
// navegador ou dispositivo (cross-device).
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});
