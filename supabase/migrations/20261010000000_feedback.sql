/*
# Apleide — Caixa de feedback (reclamações / sugestões / bug)

## Resumo
Cria a tabela `feedback`, que recebe os envios da caixa de feedback do site.
Qualquer usuário logado e com e-mail confirmado (aluno ou professor, aprovado
ou não) pode enviar um feedback com uma categoria (reclamacao | sugestao | bug),
uma mensagem com tamanho limitado e, opcionalmente, um único anexo (PDF ou
imagem) guardado fora do banco. Cada envio é identificado: além de user_id,
guardamos um "snapshot" do nome e do e-mail de quem enviou, para que a listagem
administrativa seja autossuficiente mesmo se o perfil mudar depois.

O fluxo é "enviar e pronto": o usuário NÃO possui tela de histórico dos próprios
envios. Somente o administrador lê tudo, pela área administrativa, pelo caminho
service_role (que ignora RLS). O status por envio (novo | lido | resolvido) e os
anexos também são gerenciados apenas por esse caminho administrativo.

## Alterações
1. CREATE TABLE IF NOT EXISTS public.feedback com:
   - id UUID PRIMARY KEY DEFAULT gen_random_uuid()
   - user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
   - submitter_name TEXT              (snapshot do nome de quem enviou)
   - submitter_email TEXT NOT NULL    (snapshot do e-mail de quem enviou)
   - category TEXT NOT NULL CHECK (category IN ('reclamacao','sugestao','bug'))
   - message TEXT NOT NULL CHECK (char_length(message) <= 4000)
   - attachment_path TEXT             (caminho no bucket privado; NULL = sem anexo)
   - attachment_mime TEXT             (mime real validado no servidor)
   - status TEXT NOT NULL DEFAULT 'novo' CHECK (status IN ('novo','lido','resolvido'))
   - created_at TIMESTAMPTZ DEFAULT now()
2. ALTER TABLE feedback ENABLE ROW LEVEL SECURITY.
3. Política RLS única `insert_own_feedback`: permite apenas INSERT, para o papel
   'authenticated', com WITH CHECK (auth.uid() = user_id). NÃO há política de
   SELECT/UPDATE/DELETE.
4. Índices idx_feedback_created_at(created_at) e idx_feedback_user_id(user_id).

## Notas
- Idempotente (CREATE TABLE IF NOT EXISTS / DROP POLICY IF EXISTS antes de
  CREATE POLICY / CREATE INDEX IF NOT EXISTS) e NÃO destrutiva: nenhuma tabela,
  coluna, política, trigger ou constraint existente é removida ou enfraquecida.
- Escolha de RLS (importante): a tabela tem RLS HABILITADA e exatamente uma
  política permissiva, só de INSERT. Com RLS habilitada e SEM política de SELECT,
  UPDATE ou DELETE, um usuário logado (papel 'authenticated', via chave anon)
  NÃO consegue ler, alterar ou apagar nenhuma linha de feedback — nem as suas.
  Isso implementa, no próprio banco, o requisito "enviar e pronto / sem tela de
  histórico". Toda a leitura administrativa e a troca de status passam pelas
  rotas service_role (lib/supabase/admin.ts), e o service_role ignora RLS.
- Snapshot de identidade: submitter_name/submitter_email são gravados no momento
  do envio para que o admin veja quem mandou sem depender de um JOIN com
  profiles e sem quebrar se o perfil for alterado ou removido depois.
- Anexos: o arquivo NÃO é guardado no banco. É preciso criar MANUALMENTE, no
  painel do Supabase (Storage), um bucket PRIVADO chamado `feedback-anexos`
  (NÃO público). O upload e a geração de URL assinada de download são feitos
  pelo servidor (service_role) em features posteriores; attachment_path guarda
  o caminho do objeto nesse bucket e attachment_mime o tipo real validado por
  magic bytes no servidor.
- Esta migration precisa ser aplicada MANUALMENTE no Supabase; ela não é
  executada automaticamente neste ambiente.
*/

-- 1. Tabela feedback. Guarda um snapshot de nome/e-mail do remetente para que a
--    listagem admin seja autossuficiente. O anexo fica fora do banco (bucket
--    privado feedback-anexos); aqui guardamos apenas caminho e mime real.
CREATE TABLE IF NOT EXISTS public.feedback (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  submitter_name   TEXT,
  submitter_email  TEXT NOT NULL,
  category         TEXT NOT NULL CHECK (category IN ('reclamacao', 'sugestao', 'bug')),
  message          TEXT NOT NULL CHECK (char_length(message) <= 4000),
  attachment_path  TEXT,
  attachment_mime  TEXT,
  status           TEXT NOT NULL DEFAULT 'novo' CHECK (status IN ('novo', 'lido', 'resolvido')),
  created_at       TIMESTAMPTZ DEFAULT now()
);

-- 2. RLS habilitada: sem política de SELECT/UPDATE/DELETE, o usuário logado não
--    lê nem altera nenhuma linha (implementa "enviar e pronto").
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- 3. Única política: o usuário autenticado só pode INSERIR a própria linha
--    (auth.uid() = user_id). Nenhuma política de leitura/alteração é concedida
--    propositalmente; o admin acessa tudo via service_role (ignora RLS).
DROP POLICY IF EXISTS "insert_own_feedback" ON public.feedback;
CREATE POLICY "insert_own_feedback" ON public.feedback
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 4. Índices para a listagem administrativa (ordenação por data) e para buscas
--    por usuário.
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.feedback(user_id);
