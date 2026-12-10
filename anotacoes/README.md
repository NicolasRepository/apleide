# anotacoes/

> **Aviso importante:** o conteúdo desta pasta é **contexto** sobre o estado do
> site e **notas de trabalho** acumuladas por IAs e colaboradores. **NÃO é verdade
> absoluta.** São hipóteses e observações que valiam no momento em que foram
> escritas e que podem estar desatualizadas ou incorretas. **Sempre verifique**
> antes de depender de qualquer informação aqui registrada.

Esta pasta é o **registro vivo** de contexto do projeto (antigo arquivo único
`ANOTACOES.md`, agora dividido por tema para ficar mais organizado).

## Como usar este registro

- Este é um conjunto de documentos **vivos**: qualquer IA ou colaborador pode
  registrar aqui o estado atual do site, hipóteses de trabalho, problemas
  conhecidos e tudo que julgar relevante para o contexto futuro.
- As notas devem ser **datadas** e redigidas como **entendimento atual**, não como
  garantias ou promessas.
- Prefira **acrescentar** notas datadas a reescrever o histórico. Se uma informação
  antiga ficou incorreta, acrescente uma nota nova corrigindo e, se útil, marque a
  antiga como superada.
- Se algo for incerto, **diga que é incerto** na própria nota. Não registre como
  fato o que não foi confirmado.
- Nada aqui substitui a verificação direta no código, no painel da Vercel, no
  painel do Supabase ou nos logs de produção.

## Onde adicionar novas notas datadas

**Novas notas datadas vão sempre no TOPO da lista em
[`historico-decisoes.md`](./historico-decisoes.md), com data.** Essa é a única
lista cronológica; mantenha a convenção de acrescentar no topo, sem reescrever as
entradas antigas.

## Índice dos arquivos

- [`stack-e-deploy.md`](./stack-e-deploy.md) — estado atual da stack e do deploy
  (Vercel, build cache, binários nativos do `sharp`, Node 24 em produção vs 22 no CI).
- [`problemas-conhecidos.md`](./problemas-conhecidos.md) — problemas conhecidos e
  hipóteses: `sharp` (HTTP 500), Banco/Supabase, Caixa de feedback, E-mail/Brevo.
- [`dividas-tecnicas.md`](./dividas-tecnicas.md) — dívidas técnicas e pontos de
  atenção (notas, não ordens).
- [`historico-decisoes.md`](./historico-decisoes.md) — histórico de decisões e notas
  datadas (acrescente novas entradas no topo).
