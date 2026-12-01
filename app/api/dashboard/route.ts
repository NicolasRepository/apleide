import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  // Lê o token Bearer enviado pelo cliente (sessão autenticada do navegador).
  const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  try {
    // Cria um client anon escopado ao token do usuário, colocando-o no header
    // Authorization global. Assim as queries rodam no backend como o usuário
    // autenticado e as políticas de RLS "TO authenticated" são respeitadas.
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    // Valida o token antes de executar as leituras pesadas.
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const [gamesResult, songsResult, lotoWordsResult] = await Promise.all([
      supabase.from('games').select('*, subject:subjects(*)').order('created_at'),
      supabase.from('songs').select('id', { count: 'exact', head: true }),
      supabase.from('lotoleitura_words').select('id', { count: 'exact', head: true }),
    ]);

    if (gamesResult.error) throw gamesResult.error;
    if (songsResult.error) throw songsResult.error;
    if (lotoWordsResult.error) throw lotoWordsResult.error;

    return NextResponse.json({
      games: gamesResult.data ?? [],
      songsCount: songsResult.count ?? 0,
      lotoWordsCount: lotoWordsResult.count ?? 0,
    });
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
