// Yuriko, the Tiger's Shadow (deck Sombra de Yuriko): o tutorial do ninjutsu de comandante na mesa de 4 (yurikoTutorial).
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard, type Step } from './kit';

export const HANDS = {
  yuriko: [land('Island'), ['Brainstorm', 'Instant', '{U}'], ['Force of Will', 'Instant', '{3}{U}{U}'], ['Ponder', 'Sorcery', '{U}'], ['Rhystic Study', 'Enchantment', '{2}{U}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  tutorial: [['yurikoTutorial', 'Tutorial da Yuriko (ninjutsu, mesa de 4)']],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, ME, OPP, held, put, basic, cast, resolve, attack, endCombat, pay, spellCard, me, opp, opponents, creatureCard, stageFor, toHand,
    toCommandZone, after, castCreature, ability, nextTurn, strike } = kit;

  // Uma partida só, mesa de 4 (?jogadores=4), deck Sombra de Yuriko. Turno 1: o Slither Blade ataca sem bloqueio, o
  // ninjutsu de comandante ({U}{B}) traz a Yuriko da zona de comando virada e atacando, e o gatilho dela revela o
  // Counterspell (−2 em cada oponente); depois do combate, o Slither Blade volta. No turno do oponente, Swords to
  // Plowshares manda a Yuriko de volta para a zona de comando (a taxa fica +0: ninjutsu não é conjurar). Turno 2: o
  // Slither Blade e o Ornithopter atacam, o ninjutsu devolve o Ornithopter, o Sensei's Divining Top ({1}) põe o
  // Temporal Trespass no topo antes do dano, e o gatilho revela o Trespass: −11 em cada oponente.
  const YURIKO_TEXT = 'Commander ninjutsu {U}{B} ({U}{B}, Return an unblocked attacker you control to hand: Put this card onto the battlefield from your hand or the command zone tapped and attacking.)\nWhenever a Ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand. Each opponent loses life equal to that card\'s mana value.';
  const TRIGGER_TEXT = 'Whenever a Ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand. Each opponent loses life equal to that card\'s mana value.';
  const TOP_TEXT = '{1}: Look at the top three cards of your library, then put them back in any order.\n{T}: Draw a card, then put Sensei\'s Divining Top on top of its owner\'s library.';
  const yurikoCard = () => creatureCard("Yuriko, the Tiger's Shadow", 1, 3, '{1}{U}{B}', 'Legendary Creature — Human Ninja', [], { commander: true, text: YURIKO_TEXT });
  const slitherBlade = () => creatureCard('Slither Blade', 1, 2, '{U}', 'Creature — Naga Rogue', [], { text: 'This creature can\'t be blocked.' });
  const ornithopter = () => creatureCard('Ornithopter', 0, 2, '{0}', 'Artifact Creature — Thopter', ['FLYING'], { artifact: true });
  const libCard = (name: string, typeLine: string, manaCost: string, extra: Record<string, unknown> = {}) =>
    ({ id: lab.newId(), controller: ME, ...lab.card(name, { typeLine, manaCost, land: /Land/.test(typeLine), ...extra }) });
  /** Ninjutsu de comandante: o atacante não bloqueado volta para a mão (custo) e a habilidade vai à pilha com a carta da Yuriko. */
  const ninjutsu = (key: string): Step => [0, () => {
    const x = held()[key], y = me().commandZone[0], stackId = lab.newId();
    held().ninja = y; held().ninjaStack = stackId; held().swapped = x;
    me().battlefield = me().battlefield.filter((c: any) => c !== x);
    toHand({ ...x, tapped: false, attacking: false });
    const s = lab.state(); s.combat = s.combat.filter((e: any) => e.attacker !== x.id);
    lab.emit('left', { card: structuredClone(x), sourceId: x.id, actor: ME, from: 'Battlefield', to: 'Hand', reason: 'ninjutsu', swapFor: y.id });
    s.stack.push({ id: stackId, text: 'Commander ninjutsu {U}{B}', kind: 'ability', source: structuredClone(y), controller: ME });
    lab.emit('ability-activated', { card: structuredClone(y), sourceId: y.id, actor: ME, stackId, to: 'Stack', text: 'Commander ninjutsu {U}{B}' });
  }];
  /** A habilidade resolve: a Yuriko sai da zona de comando e entra no lugar dele, virada e atacando. */
  const ninjaEnters: Step = [0, () => {
    const y = held().ninja, x = held().swapped, s = lab.state();
    s.stack = s.stack.filter((e: any) => e.id !== held().ninjaStack);
    me().commandZone = [];
    const entered = put('me', { ...y, tapped: true, attacking: true, sick: true });
    held().cmd = entered;
    s.combat.push({ attacker: entered.id, defender: OPP, defenderKind: 'player', blockers: [] });
    lab.emit('entered', { card: structuredClone(entered), sourceId: entered.id, actor: ME, from: 'Command', to: 'Battlefield', reason: 'ninjutsu', swapWith: x.id, swapName: x.name, stackId: held().ninjaStack });
  }];
  /** O gatilho da Yuriko: revela o topo (janela das cartas reveladas) e a carta vai para a mão. */
  const revealTop = (card: () => any) => ability(() => held().cmd, TRIGGER_TEXT, () => {
    const c = card(); held().revealed = c;
    me().library--; toHand(c);
    lab.state().revealView = { seq: lab.newId(), source: structuredClone(held().cmd), cards: [structuredClone(c)], waiting: false, mine: true };
  }, 1000);
  /** A janela fecha e cada oponente perde vida igual ao valor de mana da carta revelada (o dreno até cada retrato). */
  const eachOpponentLoses = (n: number): Step => [0, () => {
    delete lab.state().revealView;
    const y = held().cmd;
    for (const p of opponents()) { p.life -= n; lab.emit('life-changed', { actor: p.id, delta: -n, loss: true, card: structuredClone(y), sourceId: y.id }); }
  }];

  return {
    yurikoTutorial: {
      note: 'Tutorial da Yuriko (mesa de 4): dois turnos de ninjutsu de comandante; o gatilho revela o Counterspell (−2 em cada oponente) e, com o topo arrumado pelo Sensei\'s Divining Top, o Temporal Trespass (−11 em cada oponente). No meio, Swords to Plowshares manda a Yuriko de volta para a zona de comando, e a taxa continua +0.',
      steps: [
        [0, () => {
          stageFor(HANDS.yuriko, [() => basic('Island'), () => basic('Swamp'), () => basic('Island'), () => basic('Swamp')],
            [() => basic('Plains'), () => basic('Plains'), () => basic('Island'), 'small'], [40, 40]);
          for (const p of opponents()) p.life = 40;
          me().library = 62;
          held().top = put('me', lab.card("Sensei's Divining Top", { typeLine: 'Artifact', manaCost: '{1}', artifact: true, text: TOP_TEXT }));
          held().blade = put('me', { ...slitherBlade(), sick: false });
          held().thopter = put('me', { ...ornithopter(), sick: false });
          toCommandZone(yurikoCard(), 0);
          lab.state().phase = 'COMBAT_BEGIN';
        }],
        // ---- turno 1
        [1000, () => { attack([held().blade]); lab.state().phase = 'COMBAT_DECLARE_BLOCKERS'; }],
        ...pay(2, '{U}{B}', 500, () => {}),
        after(570, [ninjutsu('blade')])[0]!,
        after(2300, [ninjaEnters])[0]!,
        [1200, () => { strike([held().cmd], 'regular'); }],
        ...after(1050, revealTop(() => libCard('Counterspell', 'Instant', '{U}{U}'))),
        after(1300, [eachOpponentLoses(2)])[0]!,
        [1900, () => { endCombat(); }],
        ...pay(1, '{U}', 30, () => {}),
        ...castCreature(slitherBlade, 'blade', 'Hand', 780),
        // ---- turno do oponente: Swords to Plowshares na Yuriko, que vai para a zona de comando (taxa +0)
        [1500, () => {
          const s = lab.state(); s.turn++; s.activePlayer = OPP; s.phase = 'UPKEEP';
          for (const c of opp().battlefield) c.tapped = false;
          lab.emit('turn', { actor: OPP, turn: s.turn });
        }],
        [900, () => {
          lab.state().phase = 'MAIN1';
          for (const x of opp().battlefield.filter((y: any) => y.name === 'Plains').slice(0, 1)) x.tapped = true;
          held().swords = spellCard('Swords to Plowshares', 'Instant', '{W}', 'Exile target creature. Its controller gains life equal to its power.', OPP);
          held().swordsStack = cast(held().swords, { cards: [held().cmd.id], players: [] });
        }],
        [1780, () => {
          const y = held().cmd;
          me().battlefield = me().battlefield.filter((x: any) => x !== y);
          toCommandZone({ ...y, tapped: false, attacking: false, sick: false, damage: 0 }, 0);
          lab.emit('left', { card: structuredClone(y), sourceId: y.id, actor: ME, from: 'Battlefield', to: 'Command' });
          lab.lifeChange(ME, y.power);
          resolve(held().swords, held().swordsStack);
        }],
        // ---- turno 2
        [1520, () => { nextTurn(); }],
        [450, () => {
          lab.state().phase = 'DRAW';
          me().library--; toHand(libCard('Preordain', 'Sorcery', '{U}'));
          lab.emit('draw', { actor: ME });
        }],
        [750, () => { attack([held().blade, held().thopter]); lab.state().phase = 'COMBAT_DECLARE_BLOCKERS'; }],
        ...pay(2, '{U}{B}', 480, () => {}),
        after(570, [ninjutsu('thopter')])[0]!,
        after(2290, [ninjaEnters])[0]!,
        // O Top ({1}), ainda no combate, antes do dano: olha os três do topo e põe o Temporal Trespass em cima.
        ...pay(1, '{1}', 750, () => {}),
        [0, () => {
          const t = held().top, id = lab.newId(); held().topStack = id;
          lab.state().stack.push({ id, text: '{1}: Look at the top three cards of your library, then put them back in any order.', kind: 'ability', source: structuredClone(t), controller: ME });
          lab.emit('ability-activated', { card: structuredClone(t), sourceId: t.id, actor: ME, trigger: false, text: '{1}: Look at the top three cards of your library, then put them back in any order.', stackId: id, to: 'Stack' });
        }],
        [1020, () => {
          const cards = [libCard('Swamp', 'Basic Land — Swamp', ''), libCard('Mystical Tutor', 'Instant', '{U}'), libCard('Temporal Trespass', 'Sorcery', '{8}{U}{U}{U}')];
          held().trespass = cards[2];
          lab.state().question = { id: lab.newId(), method: 'orderTop', kind: 'order', purpose: 'library', library: 'top', title: "Sensei's Divining Top", card: structuredClone(held().top),
            options: cards.map(c => ({ label: c.name, card: structuredClone(c) })) };
        }],
        [800, () => { (globalThis.document?.querySelector('[data-lib-move="2:-1"]') as HTMLElement | null)?.click(); }],
        [600, () => { (globalThis.document?.querySelector('[data-lib-move="1:-1"]') as HTMLElement | null)?.click(); }],
        [800, () => {
          const s = lab.state(), t = held().top; delete s.question;
          s.stack = s.stack.filter((e: any) => e.id !== held().topStack);
          lab.emit('resolved', { card: structuredClone(t), sourceId: t.id, actor: ME, trigger: false, stackId: held().topStack, from: 'Stack', to: 'Battlefield' });
        }],
        [510, () => { strike([held().blade, held().cmd], 'regular'); }],
        ...after(1050, revealTop(() => held().trespass)),
        after(1320, [eachOpponentLoses(11)])[0]!,
        [1610, () => {}],
      ],
    },
  };
}
