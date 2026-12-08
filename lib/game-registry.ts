'use client';

import type { GameProps, GameType } from '@/lib/types';
import { TextoLacunado } from '@/components/games/TextoLacunado';
import { TextoFatiado } from '@/components/games/TextoFatiado';
import { FatiadoELacunado } from '@/components/games/FatiadoELacunado';
import { Lotoleitura } from '@/components/games/Lotoleitura';
import { Forca } from '@/components/games/Forca';
import { MemoriaLotoleitura } from '@/components/games/MemoriaLotoleitura';
import { FabricaPalavras } from '@/components/games/FabricaPalavras';
import { TrocaLetra } from '@/components/games/TrocaLetra';

export const GAME_TYPE_COMPONENTS: Record<GameType, React.ComponentType<GameProps>> = {
  texto_lacunado: TextoLacunado,
  texto_fatiado: TextoFatiado,
  fatiado_lacunado: FatiadoELacunado,
  lotoleitura_vogais: Lotoleitura,
  lotoleitura_consoantes: Lotoleitura,
  lotoleitura_completa: Lotoleitura,
  forca: Forca,
  memoria_lotoleitura: MemoriaLotoleitura,
  fabrica_palavras: FabricaPalavras,
  troca_letra: TrocaLetra,
};

export function getGameComponent(gameType: GameType): React.ComponentType<GameProps> | null {
  return GAME_TYPE_COMPONENTS[gameType] ?? null;
}
