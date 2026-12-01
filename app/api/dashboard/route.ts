import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  // Lê o token Bearer enviado pelo cliente (sessão autenticada do navegador).
  const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

  // Client anônimo: lê APENAS o catálogo público (sem header de Authorization).
  // As políticas de RLS "TO anon, authenticated" liberam essas leituras e
  // nenhum dado específico de usuário é exposto aqui.
  const anonClient = () => createClient(supabaseUrl, supabaseAnonKey);

  try {
    // Com token: escopa o client ao token do usuário (header Authorization
    // global) e valida a sessão via getUser antes das leituras. Sem token
    // (visitante/anon): usa o client anônimo direto.
    let supabase = token
      ? createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
      : anonClient();

    if (token) {
      // Valida o token antes de executar as leituras pesadas.
      const {
        data: { user },
      } = await supabase.auth.getUser(token);
      if (!user) {
        // Token presente porém inválido/expirado (ex.: sessão antiga do
        // navegador). O catálogo retornado é PÚBLICO, então não bloqueamos a
        // página com 401: caímos no caminho anônimo (sem Authorization) e
        // seguimos com as mesmas SELECTs públicas do visitante.
        supabase = anonClient();
      }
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
  } catch (error) {
    // Log server-side para facilitar diagnóstico (um 500 aqui indica falha de
    // leitura do catálogo público, não de autenticação).
    console.error('Erro ao montar o dashboard (/api/dashboard):', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
