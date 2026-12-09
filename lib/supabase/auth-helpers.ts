import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from './server';
import { createSupabaseAdminClient } from './admin';
import type { AccountStatus, UserRole } from '@/lib/types';

// Resolve o perfil do solicitante autenticado a partir de DUAS fontes, nesta
// ordem:
//   1. Authorization: Bearer <token> (comportamento histórico; mantém os
//      clientes que ainda enviam o token funcionando durante a transição).
//   2. Sessão em cookie (createServerClient do @supabase/ssr), usada quando não
//      há header Bearer, agora que a sessão do navegador vive em cookie.
// Em ambos os casos o perfil é carregado via cliente admin (service_role),
// exatamente como antes. Este caminho duplo garante que nenhum fluxo
// autenticado (admin, /api/me/delete, upload, etc.) regrida enquanto os
// clientes migram do Bearer para o cookie.
export async function getRequestProfile(
  request: Request
): Promise<{ id: string; role: UserRole; account_status?: AccountStatus } | null> {
  const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';

  let userId: string | null = null;

  if (token) {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
    );
    const {
      data: { user },
    } = await anon.auth.getUser(token);
    userId = user?.id ?? null;
  } else {
    // Sem Bearer: valida a sessão pelo cookie da requisição.
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  if (!userId) return null;

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id, role, account_status')
    .eq('id', userId)
    .maybeSingle();

  return profile as { id: string; role: UserRole; account_status?: AccountStatus } | null;
}
