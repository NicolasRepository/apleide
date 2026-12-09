import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    // A sessão do navegador agora vive em cookie (@supabase/ssr). Quando a
    // requisição traz esse cookie (same-origin), autenticamos por ele via
    // createServerClient. Mantemos o caminho Bearer como fallback para clientes
    // que ainda enviam Authorization, de modo que progresso continue sendo
    // salvo em ambos os casos.
    const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

    // Client escopado à sessão do usuário: com Bearer usa o header Authorization
    // global; sem Bearer usa o client de cookie. Em ambos os casos as
    // SELECT/INSERT respeitam as políticas de RLS "TO authenticated".
    const supabase = token
      ? createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
      : await createSupabaseServerClient();

    const {
      data: { user },
    } = token ? await supabase.auth.getUser(token) : await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const { gameSlug, score, completed } = body as {
      gameSlug: string;
      score: number;
      completed: boolean;
    };

    if (!gameSlug || typeof score !== 'number') {
      return NextResponse.json(
        { error: 'gameSlug e score são obrigatórios' },
        { status: 400 }
      );
    }

    const { data: game } = await supabase
      .from('games')
      .select('id')
      .eq('slug', gameSlug)
      .maybeSingle();

    if (!game) {
      return NextResponse.json({ error: 'Jogo não encontrado' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('user_progress')
      .insert({
        user_id: user.id,
        game_id: game.id,
        score,
        completed: completed ?? true,
      })
      .select()
      .single();

    if (error) {
      console.error('progress POST insert falhou:', error);
      return NextResponse.json({ error: 'Erro ao salvar o progresso' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
