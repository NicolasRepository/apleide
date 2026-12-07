# Templates de e-mail do Apleide

Esta pasta contém os templates HTML dos e-mails transacionais do Apleide,
versionados como assets de referência. **Eles não fazem parte do build do Next.js**:
são arquivos `.html` estáticos que o dono do projeto cola na configuração do provedor
de e-mail.

Cada arquivo de e-mail é um documento HTML completo e autônomo (com `<!DOCTYPE html>`,
cabeçalho e rodapé já inline), pensado para ser colado diretamente. O arquivo
`_base.html` documenta o esqueleto compartilhado (cabeçalho com logo em barra laranja +
rodapé) e marca onde o corpo de cada e-mail entra.

> **Nunca use comentários HTML (`<!-- ... -->`) nos templates enviáveis.** O editor de
> templates do Supabase falha de forma **silenciosa** ao salvar quando o HTML contém
> comentários: ele mantém o conteúdo antigo sem erro aparente e o e-mail desatualizado
> continua sendo enviado. Por isso os quatro templates enviáveis
> (`confirmar-cadastro.html`, `redefinir-senha.html`, `alterar-email.html`,
> `magic-link.html`) **não** têm comentários; toda documentação sobre eles mora aqui,
> neste README. O `_base.html` mantém comentários apenas porque é um esqueleto de
> referência e **nunca** é colado no Supabase — se copiar um trecho dele para um template
> enviável, remova os comentários antes de colar. (Ver AGENTS.md, seção 4.)

## Premissa de entrega

> **Assumimos que o Brevo é o provedor SMTP do Supabase Auth.**

Ou seja, o Supabase Auth continua gerando e renderizando os e-mails (usando as suas
variáveis de template), e o Brevo apenas entrega as mensagens via SMTP. Por isso os
templates usam as variáveis do **Supabase Auth**:

- `{{ .ConfirmationURL }}` — link de ação (confirmação, redefinição, etc.).
- `{{ .Email }}` — e-mail atual da conta.
- `{{ .NewEmail }}` — novo e-mail (fluxo de troca de e-mail).

### Alternativa: envio pelos templates/API do próprio Brevo

Se o dono optar por enviar os e-mails pelos **templates ou pela API do próprio Brevo**
(em vez de usar o Brevo só como SMTP do Supabase), as variáveis acima precisam ser
trocadas pela sintaxe do Brevo, por exemplo:

| Supabase Auth          | Brevo (templates/API)        |
| ---------------------- | ---------------------------- |
| `{{ .ConfirmationURL }}` | `{{ params.confirmation_url }}` |
| `{{ .Email }}`           | `{{ params.email }}`            |
| `{{ .NewEmail }}`        | `{{ params.new_email }}`        |

> Observação: a configuração do Brevo (credenciais, templates e integração) é feita
> manualmente, fora deste repositório (ver AGENTS.md, seção 4).

## Mapeamento dos arquivos

Cada arquivo corresponde a um e-mail do Supabase Auth (Authentication → Email Templates):

| Arquivo                  | E-mail do Supabase Auth | Assunto sugerido                   | Variáveis                                       |
| ------------------------ | ----------------------- | ---------------------------------- | ----------------------------------------------- |
| `confirmar-cadastro.html` | Confirm signup          | Confirme seu e-mail — Apleide      | `{{ .ConfirmationURL }}`                        |
| `redefinir-senha.html`    | Recuperação (OTP por e-mail; ver nota) | Redefinição de senha — Apleide     | `{{ .Token }}` (código de 6 dígitos; **sem** link que autentica) |
| `alterar-email.html`      | Change email address    | Confirme seu novo e-mail — Apleide | `{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .NewEmail }}` |
| `magic-link.html`         | Magic Link (opcional)   | Seu link de acesso — Apleide       | `{{ .ConfirmationURL }}`                        |

`_base.html` é apenas o esqueleto documentado; não é um e-mail enviável por si só.

### Nota sobre `redefinir-senha.html` (recuperação por código)

Este e-mail **não** usa `{{ .ConfirmationURL }}`. O app dispara a recuperação via
`signInWithOtp`, cujo link mágico **autentica/loga** o usuário ao ser clicado. Por decisão
de segurança (Opção C), o e-mail de recuperação não pode conter nenhum link que logue o
usuário: ele traz apenas o código de 6 dígitos `{{ .Token }}`, que o usuário digita em
`/redefinir-senha`. O único link do e-mail é um link "burro" de navegação (URL absoluta e
fixa `https://apleide.vercel.app/redefinir-senha`, sem token) que só abre a página.

Como o disparo usa `signInWithOtp` (OTP por e-mail), o código `{{ .Token }}` é renderizado
pelo template de **Magic Link / e-mail OTP** do Supabase — e não necessariamente pelo
template "Reset password". **Confirme no painel** (Authentication → Email Templates) qual
template está efetivamente sendo usado no disparo de recuperação antes de colar este HTML.

> As variáveis `{{ .Token }}` (código OTP) e `{{ .ConfirmationURL }}` são mutuamente
> exclusivas neste e-mail: use **apenas** `{{ .Token }}`.

## Logo (`{{LOGO_URL}}`)

Todos os templates usam o placeholder literal `{{LOGO_URL}}` no `<img>` do cabeçalho.
**Substitua `{{LOGO_URL}}` por uma URL pública** do PNG da logo (um endereço acessível
pela internet, já que clientes de e-mail não têm acesso aos assets locais do projeto).
O logo é renderizado em 48×48 px ao lado da palavra "Apleide".

## Paleta de marca (referência)

Valores retirados de `tailwind.config.ts` (`theme.extend.colors.brand`) e das cores de
texto do site:

| Uso                         | Hex       |
| --------------------------- | --------- |
| Laranja principal (500/DEFAULT) | `#FF6600` |
| Laranja hover (600)         | `#E55A00` |
| Fundo suave (50)            | `#FFF2E5` |
| Borda (100)                 | `#FFE0C2` |
| Laranja claro (400)         | `#FF8519` |
| Laranja escuro (700)        | `#CC4F00` |
| Texto escuro (títulos)      | `#1F2937` |
| Texto do corpo              | `#374151` |
| Texto secundário            | `#6B7280` |

**Fonte:** Arial, Helvetica, sans-serif (segura para e-mail). O site usa Inter, mas
clientes de e-mail não podem depender dela.

## Especificação de layout

- Tabelas (`table`) para estrutura, largura máxima de 600px, **estilos sempre inline**.
- Cartão: fundo branco, `border-radius: 16px`, borda `1px solid #FFE0C2`.
- Cabeçalho: barra sólida `#FF6600` com logo + "Apleide" em branco, negrito, 26px.
- Rodapé: fundo `#FFF2E5`, texto `#6B7280` 12px, nome da marca em `#FF6600`, tagline
  "Plataforma educacional de jogos para alfabetização e ensino fundamental.", aviso
  "Se você não solicitou este e-mail, pode ignorá-lo com segurança." e "© 2026 Apleide".
- Botão principal (CTA): fundo `#FF6600`, texto branco negrito, `padding: 14px 32px`,
  `border-radius: 12px`, como âncora envolvida em tabela (bulletproof button).
- Abaixo do botão, cada e-mail mostra o link bruto em `#FF6600` (`word-break: break-all`)
  como fallback.
