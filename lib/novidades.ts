export type Novidade = {
  data: string;
  titulo: string;
  descricao: string;
  tag?: 'Novo' | 'Melhoria';
};

// Changelog versionado no repositório, voltado a professores e administradores.
// Ordenado do mais novo para o mais antigo. Edite esta lista para anunciar
// novas entregas (Fase 1: estático, sem banco de dados e sem editor administrativo).
export const novidades: Novidade[] = [
  {
    data: '08/12/2026',
    tag: 'Novo',
    titulo: 'Jogo Fábrica de Palavras',
    descricao:
      'Chegou a Fábrica de Palavras! A turma monta palavras arrastando letras de um monte para a bandeja e vai descobrindo quantas palavras diferentes cabem nas mesmas letras. Pensado para a lousa interativa, com letras grandes para as crianças alcançarem e montarem juntas.',
  },
  {
    data: '08/12/2026',
    tag: 'Novo',
    titulo: 'Jogo Troca-Letra',
    descricao:
      'Um novo jogo que mostra como trocar uma única letra muda a palavra: de PATO para GATO, de GATO para RATO, formando uma corrente. A criança toca na letra e escolhe outra no teclado, com dica quando precisar, treinando os sons e a escrita de um jeito divertido na lousa.',
  },
  {
    data: '07/12/2026',
    tag: 'Melhoria',
    titulo: 'Mais segurança para contas, imagens e acesso',
    descricao:
      'Reforçamos a segurança da plataforma: as contas ficaram mais protegidas contra tentativas de acesso indevido às áreas administrativas, o envio de imagens agora passa por uma conferência que só aceita fotos de verdade (bloqueando arquivos disfarçados), e o login ganhou proteções extras para manter os dados de cada pessoa mais seguros. Tudo isso acontece nos bastidores, sem mudar o jeito de usar o site.',
  },
  {
    data: '07/12/2026',
    tag: 'Melhoria',
    titulo: 'Site mais estável e salvamento de progresso corrigido',
    descricao:
      'Corrigimos uma falha que impedia o progresso dos jogos de ser salvo e deixamos o site mais resistente, pronto para muitas pessoas usando ao mesmo tempo. Também criamos verificações automáticas que conferem cada página antes de qualquer novidade ir para o ar, para que tudo continue funcionando direitinho.',
  },
  {
    data: '07/12/2026',
    tag: 'Melhoria',
    titulo: 'Visual novo do site',
    descricao:
      'Deixamos a página inicial mais bonita e moderna e demos uma repaginada no visual do site inteiro, com cores e espaços mais harmoniosos. O nome Apleide ganhou uma fonte mais caprichada, e o restante do site manteve uma letra fácil de ler para as crianças. As telas dos jogos continuam como você já conhece.',
  },
  {
    data: '01/12/2026',
    tag: 'Novo',
    titulo: 'Jogo da Forca',
    descricao:
      'Chegou o Jogo da Forca! Você escolhe entre o modo normal, com 5 vidas, ou o modo infinito, para brincar sem contar erros. A professora cadastra as próprias palavras e frases, deixando o jogo com a cara da sua turma.',
  },
  {
    data: '01/12/2026',
    tag: 'Novo',
    titulo: 'Jogo da memória com Lotoleitura',
    descricao:
      'Um novo jogo da memória usando a Lotoleitura. Dá para montar partidas com 5, 10 ou 20 imagens, e a criança associa cada palavra à imagem correspondente, treinando leitura de um jeito divertido.',
  },
  {
    data: '01/12/2026',
    tag: 'Melhoria',
    titulo: 'Jogar novamente ficou mais fácil',
    descricao:
      'Ao terminar um exercício, você pode jogar novamente com o mesmo conteúdo, para reforçar o que a turma viu, ou pedir um conteúdo sorteado, para variar as atividades sem precisar configurar tudo de novo.',
  },
  {
    data: '01/12/2026',
    tag: 'Melhoria',
    titulo: 'Ajustes de texto e de interface',
    descricao:
      'Fizemos correções de texto, como o plural de "imagens", e pequenos ajustes na interface para deixar as telas mais claras e agradáveis de usar no dia a dia da sala de aula.',
  },
  {
    data: '01/12/2026',
    tag: 'Melhoria',
    titulo: 'Tela de carregamento das imagens',
    descricao:
      'Adicionamos uma tela de carregamento que espera as imagens ficarem prontas antes de mostrar o exercício. Assim a atividade começa completa, sem figuras aparecendo aos poucos durante o jogo.',
  },
];
