import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  // Lê o token Bearer, se enviado (clientes ainda não migrados). A sessão
  // migrada do navegador viaja em cookie (@supabase/ssr), então quando não há
  // Bearer tentamos validar a sessão pelo cookie da requisição.
  const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

  // Client anônimo: lê APENAS o catálogo público (sem header de Authorization).
  // As políticas de RLS "TO anon, authenticated" liberam essas leituras e
  // nenhum dado específico de usuário é exposto aqui.
  const anonClient = () => createClient(supabaseUrl, supabaseAnonKey);

  try {
    // Prioridade: (1) Bearer -> client escopado ao token; (2) sem Bearer ->
    // client de cookie (sessão migrada); (3) sem sessão válida -> client
    // anônimo. O catálogo retornado é PÚBLICO, então sessões inválidas não
    // bloqueiam a página (sem 401): caímos no caminho anônimo.
    let supabase;

    if (token) {
      supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const {
        data: { user },
      } = await supabase.auth.getUser(token);
      if (!user) {
        // Token presente porém inválido/expirado (ex.: sessão antiga do
        // navegador): segue como visitante anônimo.
        supabase = anonClient();
      }
    } else {
      // Sem Bearer: valida a sessão pelo cookie. Com usuário, mantém o client
      // de cookie (RLS "TO authenticated"); sem usuário, usa o anônimo.
      const cookieClient = await createSupabaseServerClient();
      const {
        data: { user },
      } = await cookieClient.auth.getUser();
      supabase = user ? cookieClient : anonClient();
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
