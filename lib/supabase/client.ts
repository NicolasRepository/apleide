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
    flowType: 'implicit',
  },
});
