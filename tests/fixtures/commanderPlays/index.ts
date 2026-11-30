// Jogadas de comandantes do laboratório de efeitos: o plano de jogo de cada comandante de deck pronto e os tutoriais
// acontecendo na mesa, para conferir e gravar os vídeos de divulgação. Um arquivo por comandante; o que eles têm em comum
// (tipos, mão, conjurar, gatilhos, combate) está em kit.ts.
//
// Comandante novo:
//   1. crie `<comandante>.ts` como os outros (yshtola.ts é um bom modelo): exporte `HANDS` (a mão de cada jogada, só com
//      cartas do deck dele), `buttons` (em `tutorial`, com chaves que nenhum outro comandante usa) e `plays(kit)`;
//   2. importe aqui e ponha no fim de `COMMANDERS`. Não precisa mexer no arquivo de outro comandante.
import type { CommanderButtons, CommanderKit, CommanderPlay, PlayButton, PlayKit } from './kit';
import { createCommanderKit } from './kit';
import * as krenko from './krenko';
import * as yuriko from './yuriko';
import * as edgar from './edgar';
import * as yshtola from './yshtola';
import * as atraxa from './atraxa';
import * as gisa from './gisa';
import * as atarka from './atarka';

export type { CommanderPlay, PlayKit } from './kit';

interface CommanderModule {
  buttons: CommanderButtons;
  plays(kit: CommanderKit): Record<string, CommanderPlay>;
}

/**
 * Os comandantes, na ordem dos botões dentro de cada seção do painel (`plan`, `moments`, `tutorial`): os tutoriais na ordem
 * em que foram feitos, e os que só têm o plano de jogo no fim.
 */
const COMMANDERS: CommanderModule[] = [krenko, yuriko, edgar, yshtola, atraxa, gisa, atarka];

const SECTIONS: (keyof CommanderButtons)[] = ['plan', 'moments', 'tutorial'];

/** Os botões, na ordem do painel: seção por seção, cada uma com os comandantes na ordem de `COMMANDERS`. */
export const COMMANDER_PLAY_BUTTONS: PlayButton[] = SECTIONS.flatMap(section => COMMANDERS.flatMap(c => c.buttons[section] ?? []));

export function createCommanderPlays(playKit: PlayKit): Record<string, CommanderPlay> {
  const kit = createCommanderKit(playKit);
  return Object.assign({}, ...COMMANDERS.map(c => c.plays(kit)));
}
