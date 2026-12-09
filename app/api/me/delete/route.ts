import { NextRequest, NextResponse } from 'next/server';
import { getRequestProfile } from '@/lib/supabase/auth-helpers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Exclusão da própria conta pelo usuário logado.
// A autenticação usa o mesmo padrão das rotas de administração via
// getRequestProfile, que resolve o usuário pela sessão em cookie (@supabase/ssr)
// ou, como fallback, pelo cabeçalho Authorization (Bearer). A remoção é imediata
// via cliente service-role. A conta do administrador nunca depende desta rota.
//
// Segurança (CSRF): apenas o método DELETE é aceito. O antigo handler POST foi
// removido porque, combinado com a resolução por cookie, permitia que um
// formulário HTML em site de terceiros disparasse a exclusão silenciosa da conta
// da vítima (CSRF). Formulários HTML não conseguem emitir DELETE cross-site.
// Como defesa em profundidade, a rota também rejeita requisições cross-site
// detectadas via Sec-Fetch-Site ou Origin divergente.

// Bloqueia requisições cross-site. Permissivo quando os cabeçalhos estão
// ausentes, pois um fetch legítimo same-origin pode omitir Origin.
function isCrossSite(request: NextRequest): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return true;
  }

  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return true;
  }

  return false;
}

export async function DELETE(request: NextRequest) {
  try {
    if (isCrossSite(request)) {
      return NextResponse.json({ error: 'Origem não permitida' }, { status: 403 });
    }

    const caller = await getRequestProfile(request);
    if (!caller) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin.auth.admin.deleteUser(caller.id);

    if (error) {
      console.error('me/delete DELETE falhou:', error);
      return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
