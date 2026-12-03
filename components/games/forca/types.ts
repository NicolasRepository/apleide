export const MAX_LIVES = 5;

// Chave namespaced para guardar a lista digitada pelo professor no
// localStorage do navegador. Persistência local por dispositivo: evita perder
// a lista ao sair sem querer da tela de configuração. Não usa o banco.
export const FORCA_PALAVRAS_KEY = 'apleide:forca:palavras';

export type ForcaMode = 'normal' | 'infinito';

export interface ForcaRound {
  answer: string;
  mode: ForcaMode;
  // Lista completa digitada pelo professor, para re-sortear novas palavras sem
  // voltar à tela de configuração.
  entries: string[];
  // Contador de sorteios: usado como parte da key do ForcaContent para forçar
  // a remontagem (zera vidas/letras/erros) mesmo quando a palavra sorteada é a
  // mesma de antes.
  drawCount: number;
}
