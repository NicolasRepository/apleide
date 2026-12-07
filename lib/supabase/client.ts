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
// instalada e para preservar o fluxo de recuperação de senha: ao abrir o link
// de /redefinir-senha, o SDK lê o token da URL e dispara o evento
// PASSWORD_RECOVERY, exatamente como antes.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});
