'use client';

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Mantém a sessão no navegador e renova o token automaticamente.
    persistSession: true,
    autoRefreshToken: true,
    // Necessário para o fluxo de redefinição de senha: ao abrir o link de
    // recuperação (/redefinir-senha), o SDK lê o token do hash da URL e
    // dispara o evento PASSWORD_RECOVERY. Deixamos explícito para não
    // depender do default da versão instalada do @supabase/supabase-js.
    detectSessionInUrl: true,
    // flowType 'pkce': o token de acesso NÃO fica mais exposto no hash da URL
    // (como acontecia com o fluxo 'implicit'), reduzindo a superfície de
    // exfiltração por XSS. O pkce continua emitindo o evento PASSWORD_RECOVERY
    // ao abrir o link de recuperação, então o fluxo de /redefinir-senha segue
    // funcionando com detectSessionInUrl acima.
    //
    // NOTE (residual): o passo seguinte pretendido é migrar a sessão para
    // cookie HttpOnly usando o padrão @supabase/ssr, de modo que o token deixe
    // de ficar em storage acessível por JavaScript. Isso foi adiado porque a
    // dependência @supabase/ssr não pôde ser instalada neste ambiente (registry
    // npm bloqueado). Até lá, a sessão continua em storage do navegador, mas
    // sem o token no hash da URL.
    flowType: 'pkce',
  },
});
