/*
# Apleide — Feedback: adiciona título obrigatório

## Resumo
Acrescenta a coluna `title` à tabela `feedback` (criada em
20261010000000_feedback.sql). O título é um resumo curto de uma linha do
feedback, obrigatório para novos envios e exibido em destaque, acima da
descrição, na listagem administrativa. O limite é de 150 caracteres, coerente
com o padrão do projeto de limitar colunas de texto por CHECK (ver
message <= 4000) e suficiente para um resumo em português sem quebrar em
várias linhas na listagem.

## Alterações
1. ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS title TEXT;
2. UPDATE public.feedback SET title = 'Sem título' WHERE title IS NULL;
   (backfill das linhas pré-existentes para permitir o NOT NULL numa tabela
   já populada)
3. ALTER TABLE public.feedback ALTER COLUMN title SET NOT NULL;
4. Adiciona a constraint feedback_title_len CHECK (char_length(title) <= 150),
   protegida por um bloco DO para que a reaplicação não falhe caso ela já
   exista.

## Notas
- Esta migration precisa ser aplicada MANUALMENTE no painel do Supabase; ela
  NÃO é executada automaticamente neste ambiente.
- Idempotente (ADD COLUMN IF NOT EXISTS, backfill condicionado a NULL, CHECK
  protegida por verificação em pg_constraint) e NÃO destrutiva: nenhuma coluna,
  constraint, política ou dado existente é removido ou enfraquecido.
- O valor de backfill 'Sem título' é usado SOMENTE para as linhas que já
  existiam antes desta coluna, de modo que o NOT NULL possa ser habilitado numa
  tabela populada. Novos envios sempre fornecem um título real a partir do app
  (o formulário e a rota exigem título não vazio com até 150 caracteres).
*/

-- 1. Adiciona a coluna como nullable primeiro (seguro numa tabela populada).
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS title TEXT;

-- 2. Backfill das linhas pré-existentes (title ainda NULL) para permitir o
--    NOT NULL. Só toca linhas antigas; novos envios já trazem um título real.
UPDATE public.feedback SET title = 'Sem título' WHERE title IS NULL;

-- 3. Agora que não há mais NULL, habilita o NOT NULL.
ALTER TABLE public.feedback ALTER COLUMN title SET NOT NULL;

-- 4. Limite de tamanho (<= 150) protegido para reaplicação idempotente.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'feedback_title_len'
  ) THEN
    ALTER TABLE public.feedback
      ADD CONSTRAINT feedback_title_len CHECK (char_length(title) <= 150);
  END IF;
END $$;
