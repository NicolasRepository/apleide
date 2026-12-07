import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    // A sessão do navegador neste app vive no storage (persistSession) e é
    // enviada como Bearer token no header Authorization, igual ao padrão de
    // /api/dashboard e das rotas de administração. Autenticamos por esse token
    // em vez do cookie sb-access-token (que não existe aqui), senão o getUser
    // devolveria sempre vazio e o progresso nunca seria salvo (401).
    const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

    if (!token) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    // Client escopado ao token do usuário: o header Authorization global faz as
    // SELECT/INSERT respeitarem as políticas de RLS "TO authenticated".
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser(token);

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
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
