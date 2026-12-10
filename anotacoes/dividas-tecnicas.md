# Dívidas técnicas e pontos de atenção (notas, não ordens)

- **Next.js 13.5.1** tem aviso de vulnerabilidade de segurança — considerar upgrade.
- Há **vulnerabilidades reportadas pelo `npm audit`** — revisar.
- O **CI usa `npm install` (não `npm ci`)** porque o lock esteve defasado.
  Agora que o lock foi regenerado, **reavaliar voltar para `npm ci`**.
- **Alinhar a versão do Node** entre CI (22) e produção (24).
- A mensagem de recuperação de senha (`código inválido ou expirado`) **pode
  confundir** quando o e-mail é digitado errado — considerar mensagem mais clara.
