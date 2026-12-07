import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';

// Cliente de servidor baseado em cookies (@supabase/ssr).
//
// Substitui a abordagem antiga que montava um header Authorization a partir de
// um cookie 'sb-access-token' (nome que NUNCA correspondeu ao cookie real
// gravado pelo SDK, de modo que o getUser devolvia sempre vazio). Agora usamos
// o adaptador de cookies do @supabase/ssr ligado ao cookies() do next/headers,
// então a sessão escrita pelo cliente do navegador é lida corretamente no
// servidor. Usa SOMENTE a anon key; a service_role continua exclusiva de
// lib/supabase/admin.ts e nunca chega ao cliente.
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }: { name: string; value: string; options: CookieOptions }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // O cookies() de next/headers é somente-leitura em Server Components;
          // a escrita só funciona em Route Handlers/Server Actions. Quando o
          // refresh de token ocorre num contexto somente-leitura, ignoramos a
          // escrita: o middleware já renova e persiste os cookies no edge.
        }
      },
    },
  });
}
