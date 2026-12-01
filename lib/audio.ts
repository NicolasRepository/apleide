// Serviço de áudio reutilizável para o feedback sonoro dos jogos.
// Centraliza os quatro sons do app (clique, acerto, erro e fim de exercício).
// Deve ser chamado apenas a partir de componentes/handlers de cliente,
// pois depende de HTMLAudioElement (API do navegador).

export type SoundKey = 'click' | 'correct' | 'wrong' | 'complete';

// Mapeia cada som para o arquivo servido em public/sounds (acessível em /sounds/*.mp3).
const SOUND_SOURCES: Record<SoundKey, string> = {
  click: '/sounds/botao.mp3',
  correct: '/sounds/certo.mp3',
  wrong: '/sounds/errado.mp3',
  complete: '/sounds/fim-exercicio.mp3',
};

// Cache preguiçoso dos elementos de áudio: criamos um por som na primeira vez.
const audioCache: Partial<Record<SoundKey, HTMLAudioElement>> = {};

// Estado global de mudo. Permite silenciar todos os sons sem reescrever os jogos.
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
}

export function isMuted(): boolean {
  return muted;
}

// Obtém (ou cria) o elemento de áudio para a chave informada.
// Protegido por typeof window para nunca executar no servidor (SSR).
function getAudio(key: SoundKey): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;

  let audio = audioCache[key];
  if (!audio) {
    audio = new Audio(SOUND_SOURCES[key]);
    audio.preload = 'auto';
    audioCache[key] = audio;
  }
  return audio;
}

// Toca o som correspondente à chave.
// Reinicia currentTime para permitir repetições rápidas e engole a rejeição
// da promessa de play() (ex.: NotAllowedError por autoplay bloqueado),
// garantindo que um áudio bloqueado nunca lance erro.
export function playSound(key: SoundKey): void {
  if (muted) return;

  const audio = getAudio(key);
  if (!audio) return;

  try {
    audio.currentTime = 0;
    const result = audio.play();
    // Em navegadores modernos, play() retorna uma Promise que pode ser rejeitada.
    if (result && typeof result.catch === 'function') {
      result.catch((error) => {
        // Reprodução bloqueada (autoplay/NotAllowedError): ignoramos sem lançar.
        console.debug('playSound: reprodução bloqueada', error);
      });
    }
  } catch (error) {
    // Alguns navegadores podem lançar de forma síncrona; também ignoramos.
    console.debug('playSound: falha ao reproduzir', error);
  }
}
