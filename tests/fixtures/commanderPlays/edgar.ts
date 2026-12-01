// Edgar Markov (decks Sede de Sangue Vampírica e Banquete de Sangue): o plano de jogo com a eminência (edgarEminence), o
// tutorial numa partida só na mesa de 4 (edgarTutorial) e as mecânicas e sinergias (edgarMecanicas).
import { tokenImage } from '../tokenArt';
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard, type Step } from './kit';

export const HANDS = {
  edgar: [land('Sacred Foundry'), ['Vampire Nighthawk', 'Creature — Vampire Shaman', '{1}{B}{B}', [2, 3]], ['Cordial Vampire', 'Creature — Vampire', '{B}{B}', [1, 1]],
    ['Swords to Plowshares', 'Instant', '{W}'], ['Sorin, Imperious Bloodlord', 'Legendary Planeswalker — Sorin', '{2}{B}'], ['Boros Charm', 'Instant', '{R}{W}']],
  // ---- mão do tutorial do Edgar: só cartas que estão nos dois decks do Edgar (Sede de Sangue Vampírica e Banquete de Sangue).
  // Os terrenos dos turnos 2 e 3 na frente (a Montanha primeiro), depois os quatro vampiros que a partida conjura.
  edgarTutorial: [land('Mountain'), land('Swamp'), ['Blood Artist', 'Creature — Vampire', '{1}{B}', [0, 1]], ['Vampire Nighthawk', 'Creature — Vampire Shaman', '{1}{B}{B}', [2, 3]],
    ['Captivating Vampire', 'Creature — Vampire', '{1}{B}{B}', [2, 2]], ['Stromkirk Captain', 'Creature — Vampire Soldier', '{1}{B}{R}', [2, 2]],
    ['Swords to Plowshares', 'Instant', '{W}'], ['Mortify', 'Instant', '{1}{W}{B}']],
  /** Mecânicas e sinergias: o Cordial Vampire da mão e mais cards do Banquete de Sangue (o único deck pronto com ele). */
  edgarMecanicas: [['Cordial Vampire', 'Creature — Vampire', '{B}{B}', [1, 1]], ['Vampire Nighthawk', 'Creature — Vampire Shaman', '{1}{B}{B}', [2, 3]],
    ['Swords to Plowshares', 'Instant', '{W}'], ['Mortify', 'Instant', '{1}{W}{B}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  plan: [['edgarEminence', 'Edgar Markov (eminência)']],
  tutorial: [['edgarTutorial', 'Tutorial do Edgar Markov (eminência, mesa de 4)'],
    ['edgarMecanicas', 'Mecânicas do Edgar Markov: Blood Artist, Captivating Vampire e Cordial Vampire (mesa de 4)']],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, ME, OPP, held, basic, attack, endCombat, me, opp, opponents, lands, tapLands, creatureCard, stageFor, landDrop,
    toCommandZone, onField, after, payWith, castCommander, castCreature, ability, tokens, nextTurn, main, addCounter, strike } = kit;
  const vampireToken = () => ({ ...lab.creature('Vampire', 1, 1, ''), token: true, typeLine: 'Token Creature — Vampire', sick: true, ...tokenImage('Vampire') });

  // ---- para o tutorial (edgarTutorial)
  // Uma partida só, mesa de 4 (?jogadores=4), deck Sede de Sangue Vampírica (a mão só tem cartas que também estão no
  // Banquete de Sangue). O Edgar começa na zona de comando e os três oponentes com 40. Turno 1 (cinco terrenos): Blood
  // Artist e Vampire Nighthawk, cada um com a ficha da eminência, que dispara da zona de comando ao conjurar e resolve
  // antes do vampiro (2 e 4 vampiros). Turno 2 (seis terrenos): o Edgar é conjurado da zona de comando (a eminência não
  // dispara com ele), chega com ímpeto e ataca sozinho; o gatilho de ataque põe um marcador +1/+1 em cada um dos cinco
  // vampiros, e ele causa 5 com iniciativa (40 → 35). Turno 3 (sete terrenos): Captivating Vampire e Stromkirk Captain,
  // cada um com a sua ficha (7 e 9 vampiros); Edgar, Blood Artist, Nighthawk e as duas primeiras fichas atacam, outro
  // marcador em todos os nove, e 8 + 4 + 6 + 5 + 5 = 28 com iniciativa, sem bloqueio (35 → 7).
  const EMINENCE_TEXT = 'Eminence — Whenever you cast another Vampire spell, if Edgar is in the command zone or on the battlefield, create a 1/1 black Vampire creature token.';
  const ATTACK_TEXT = 'Whenever Edgar attacks, put a +1/+1 counter on each Vampire you control.';
  const edgarCard = () => creatureCard('Edgar Markov', 4, 4, '{3}{R}{W}{B}', 'Legendary Creature — Vampire Knight', ['FIRST_STRIKE', 'HASTE'], { commander: true });
  const bloodArtist = () => creatureCard('Blood Artist', 0, 1, '{1}{B}', 'Creature — Vampire');
  const nighthawk = () => creatureCard('Vampire Nighthawk', 2, 3, '{1}{B}{B}', 'Creature — Vampire Shaman', ['FLYING', 'DEATHTOUCH', 'LIFELINK']);
  const captivating = () => creatureCard('Captivating Vampire', 2, 2, '{1}{B}{B}', 'Creature — Vampire');
  const stromkirk = () => creatureCard('Stromkirk Captain', 2, 2, '{1}{B}{R}', 'Creature — Vampire Soldier', ['FIRST_STRIKE']);
  const vampires = () => me().battlefield.filter((x: any) => x.creature && /Vampire/.test(x.typeLine ?? ''));
  /** Os senhores e o que dão aos outros vampiros, além do +1/+1. */
  const LORDS: Record<string, string[]> = { 'Captivating Vampire': [], 'Stromkirk Captain': ['FIRST_STRIKE'] };
  const grant = (c: any, keywords: string[]) => { c.power++; c.toughness++; c.keywords = [...new Set([...(c.keywords ?? []), ...keywords])]; };
  /** O vampiro `c`, que está entrando, com o bônus de cada senhor já em campo: os números da mesa vêm prontos. */
  const withLords = (c: any) => { for (const l of me().battlefield) if (l !== c && LORDS[l.name]) grant(c, LORDS[l.name]!); return c; };
  /**
   * Um vampiro da mão: paga, vai à pilha e a eminência do Edgar (`edgar`, na zona de comando ou no campo) dispara em
   * cima dele; a ficha resolve primeiro e, depois, o vampiro entra (se for senhor, os outros vampiros ganham o bônus).
   */
  function vampireSpell(make: () => any, key: string, lands: string[], cost: string, wait: number, edgar: () => any): Step[] {
    const [castStep, [, arrive]] = castCreature(make, key) as [Step, Step];
    return [
      ...payWith(lands, cost, wait),
      castStep,
      ...after(650, ability(edgar, EMINENCE_TEXT, () => tokens(1, () => withLords(vampireToken()), 'Edgar Markov'), 900)),
      [900, () => {
        withLords(held()[key]); // ainda na pilha: entra já com os números dos senhores em campo
        arrive();
        const c = held()[key];
        if (LORDS[c.name]) for (const v of vampires()) if (v !== c) grant(v, LORDS[c.name]!);
      }],
    ];
  }

  // ---- para as mecânicas e sinergias (edgarMecanicas)
  const BLOOD_ARTIST_TEXT = 'Whenever this creature or another creature dies, target player loses 1 life and you gain 1 life.';
  const CORDIAL_TEXT = 'Whenever this creature or another creature dies, put a +1/+1 counter on each Vampire you control.';
  const cordial = () => creatureCard('Cordial Vampire', 1, 1, '{B}{B}', 'Creature — Vampire', [], { text: CORDIAL_TEXT });
  /** Um gatilho indo à pilha (sem resolver): devolve o número dele na pilha. */
  function pushTrigger(c: any, text: string, targets?: { cards: number[]; players: number[] }) {
    const id = lab.newId();
    lab.state().stack.push({ id, text, kind: 'trigger', source: structuredClone(c), controller: ME, ...(targets ? { targets } : {}) });
    lab.emit('ability-activated', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, text, stackId: id, to: 'Stack', ...(targets ? { targets } : {}) });
    return id;
  }
  /** Resolve o gatilho `id` de `c` e roda `then`. */
  function resolveTrigger(c: any, id: number, then: () => void) {
    const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== id);
    then();
    lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, stackId: id, from: 'Stack', to: 'Battlefield' });
  }

  return {
    edgarEminence: {
      note: 'Edgar Markov (eminência): ainda na zona de comando, cada vampiro conjurado traz uma ficha de vampiro; depois ele é conjurado, ataca com ímpeto e todo vampiro ganha um marcador +1/+1.',
      steps: [
        [0, () => {
          stageFor(HANDS.edgar, [...lands('Swamp', 3), ...lands('Plains', 2), ...lands('Mountain', 2)], ['small', 'land'], [40, 40]);
          toCommandZone(creatureCard('Edgar Markov', 4, 4, '{3}{R}{W}{B}', 'Legendary Creature — Vampire Knight', ['FIRST_STRIKE', 'HASTE'], { commander: true }));
          held().edgar = me().commandZone[0];
        }],
        ...([['Vampire Nighthawk', 2, 3, '{1}{B}{B}', 'Creature — Vampire Shaman', ['FLYING', 'DEATHTOUCH', 'LIFELINK']], ['Cordial Vampire', 1, 1, '{B}{B}', 'Creature — Vampire', []]] as const)
          .flatMap(([name, p, t, cost, typeLine, kw], i): Step[] => [
            [900, () => { tapLands(i ? 2 : 3); }],
            // A eminência dispara ao conjurar (com a mágica ainda na pilha) e resolve antes dela.
            ...after(300, [castCreature(() => creatureCard(name, p, t, cost, typeLine, [...kw]), `vamp${i}`)[0]!]),
            ...after(500, ability(() => held().edgar, 'Eminence — Whenever you cast another Vampire spell, if Edgar is in the command zone or on the battlefield, create a 1/1 black Vampire creature token.',
              () => tokens(1, vampireToken, 'Edgar Markov'), 700)),
            ...after(700, [castCreature(() => held()[`vamp${i}`], `vamp${i}`)[1]!]),
          ]),
        [1300, () => { nextTurn(); }], [500, main],
        [400, () => { tapLands(6); }],
        ...castCommander(1200, true),
        [900, () => { attack([held().cmd]); }],
        ...after(300, ability(() => held().cmd, 'Whenever Edgar attacks, put a +1/+1 counter on each Vampire you control.',
          () => addCounter(me().battlefield.filter((x: any) => /Vampire/.test(x.typeLine ?? '')), 'P1P1'), 900)),
        [1000, () => { strike([held().cmd], 'first-strike'); }],
        [1200, endCombat],
      ],
    },
    // ---- tutorial do Edgar (mesa de 4)
    edgarTutorial: {
      note: 'Tutorial do Edgar Markov (mesa de 4): turno 1, Blood Artist e Vampire Nighthawk com a eminência disparando da zona de comando (4 vampiros); turno 2, o Edgar é conjurado, ataca sozinho com ímpeto, marcador +1/+1 em cada vampiro e 5 de dano com iniciativa (40 → 35); turno 3, Captivating Vampire e Stromkirk Captain com as suas fichas (9 vampiros) e o ataque com outro marcador em todos: 28 de dano (35 → 7).',
      steps: [
        [0, () => {
          stageFor(HANDS.edgarTutorial, [() => basic('Plains'), () => basic('Swamp'), () => basic('Plains'), () => basic('Swamp'), () => basic('Swamp')],
            [() => basic('Plains'), () => basic('Island'), () => basic('Island'), 'artifact'], [40, 40]);
          for (const p of opponents()) p.life = 40;
          toCommandZone(edgarCard(), 0);
          held().edgar = me().commandZone[0];
        }],
        // ---- turno 1: Blood Artist e Vampire Nighthawk, cada um com a ficha da eminência (0 → 2 → 4)
        ...vampireSpell(bloodArtist, 'artist', ['Swamp', 'Plains'], '{1}{B}', 1000, () => held().edgar),
        ...vampireSpell(nighthawk, 'hawk', ['Swamp', 'Swamp', 'Plains'], '{1}{B}{B}', 1000, () => held().edgar),
        // ---- turno 2: Montanha, Edgar da zona de comando ({3}{R}{W}{B}), ataca sozinho, +1/+1 em cada vampiro (5), 5 de dano
        [1300, () => { nextTurn(); }], [500, main],
        [500, landDrop],
        ...payWith(['Mountain', 'Plains', 'Swamp', 'Swamp', 'Swamp', 'Plains'], '{3}{R}{W}{B}', 600, 300),
        ...castCommander(1300, true),
        [1000, () => { attack([held().cmd]); }],
        ...after(500, ability(() => held().cmd, ATTACK_TEXT, () => addCounter(vampires(), 'P1P1'), 1000)),
        [1100, () => { strike([held().cmd], 'first-strike'); }],
        [1100, endCombat],
        // ---- turno 3: Pântano, Captivating Vampire e Stromkirk Captain com as fichas (7, 9), ataque com cinco: 28 de dano
        [1300, () => { nextTurn(); }], [500, main],
        [500, landDrop],
        ...vampireSpell(captivating, 'captivating', ['Swamp', 'Swamp', 'Plains'], '{1}{B}{B}', 700, () => held().cmd),
        ...vampireSpell(stromkirk, 'stromkirk', ['Swamp', 'Mountain', 'Plains'], '{1}{B}{R}', 1000, () => held().cmd),
        // Atacam o Edgar e os que estavam desde o turno 1; os que entraram agora estão com enjoo de invocação.
        [1100, () => { held().attackers = vampires().filter((x: any) => !x.sick); attack(held().attackers); }],
        ...after(500, ability(() => held().cmd, ATTACK_TEXT, () => addCounter(vampires(), 'P1P1'), 1000)),
        [1100, () => { strike(held().attackers, 'first-strike'); }],
        [1000, endCombat],
      ],
    },
    // ------------------------------------------------ mecânicas e sinergias do Edgar (mesa de 4)
    // O Edgar já em campo (taxa +2), com Blood Artist, Captivating Vampire e duas fichas; os números já vêm com o +1/+1 do
    // Captivating. O Cordial Vampire é conjurado ({B}{B}) e a eminência traz a ficha antes dele (7 vampiros). O Edgar e as
    // duas fichas antigas atacam o Oponente 1: marcador +1/+1 em cada um dos sete. Ele bloqueia uma ficha com a 3/4; o Edgar
    // causa 6 com iniciativa (40 → 34), a outra ficha 3 (34 → 31), e a ficha bloqueada morre. Os dois gatilhos de morrer vão
    // juntos à pilha: o do Cordial resolve primeiro (outro marcador em cada um dos seis vampiros) e o do Blood Artist tira 1
    // do Oponente 1 (31 → 30) e dá 1 a você (40 → 41).
    edgarMecanicas: {
      note: 'Mecânicas do Edgar Markov (mesa de 4): o Cordial Vampire é conjurado e a eminência traz a ficha; o Edgar e duas fichas atacam, marcador +1/+1 em cada vampiro; uma ficha morre no bloqueio, o Cordial Vampire põe outro marcador em cada vampiro e o Blood Artist tira 1 do oponente.',
      steps: [
        [0, () => {
          const lord = (c: any) => ({ ...c, power: c.power + 1, toughness: c.toughness + 1, sick: false });
          stageFor(HANDS.edgarMecanicas, [...lands('Swamp', 3), ...lands('Plains', 2), () => basic('Mountain'),
            () => lord(bloodArtist()), () => ({ ...captivating(), sick: false }), () => lord(vampireToken()), () => lord(vampireToken())],
            [() => basic('Forest'), () => basic('Forest'), () => basic('Forest'), () => ({ ...creatureCard('Vizier of the Menagerie', 3, 4, '{3}{G}', 'Creature — Snake Cleric'), controller: OPP })], [40, 40]);
          for (const p of opponents()) p.life = 40;
          held().edgar = onField(lord(edgarCard()));
          held().cmd = held().edgar;
          held().artist = me().battlefield.find((x: any) => x.name === 'Blood Artist');
          held().blocker = opp().battlefield.find((x: any) => x.name === 'Vizier of the Menagerie');
          [held().tokenA, held().tokenB] = me().battlefield.filter((x: any) => x.token);
        }],
        // Cordial Vampire ({B}{B}): a eminência dispara do Edgar em campo e a ficha resolve antes dele (7 vampiros).
        ...vampireSpell(cordial, 'cordial', ['Swamp', 'Swamp'], '{B}{B}', 1100, () => held().edgar),
        // O ataque: o Edgar e as duas fichas antigas; marcador +1/+1 em cada um dos sete vampiros.
        [1100, () => { held().attackers = [held().edgar, held().tokenA, held().tokenB]; attack(held().attackers); }],
        ...after(500, ability(() => held().edgar, ATTACK_TEXT, () => addCounter(vampires(), 'P1P1'), 1000)),
        // O Oponente 1 bloqueia a primeira ficha com a 3/4.
        [1200, () => {
          const s = lab.state(), b = held().blocker; s.phase = 'COMBAT_DECLARE_BLOCKERS';
          b.blocking = true;
          const entry = s.combat.find((x: any) => x.attacker === held().tokenA.id); if (entry) entry.blockers = [b.id];
          lab.emit('blockers', { actor: OPP, cards: [b.id] });
        }],
        // Iniciativa: o Edgar (6/6) primeiro.
        [1300, () => {
          lab.state().phase = 'COMBAT_FIRST_STRIKE_DAMAGE';
          lab.damage(held().edgar, { player: OPP }, held().edgar.power, { combat: true, step: 'first-strike', commander: true });
          lab.settle();
        }],
        // Dano normal: a ficha livre no oponente; a bloqueada e a 3/4 trocam 3, e a ficha morre.
        [1300, () => {
          const { tokenA, tokenB, blocker } = held();
          lab.state().phase = 'COMBAT_DAMAGE';
          lab.damage(tokenB, { player: OPP }, tokenB.power, { combat: true, step: 'regular' });
          lab.damage(tokenA, { card: blocker.id }, tokenA.power, { combat: true, step: 'regular' });
          lab.damage(blocker, { card: tokenA.id }, blocker.power, { combat: true, step: 'regular' });
          lab.settle();
          lab.leave(tokenA, 'Graveyard', 'destroyed'); // a mesa já a tirou no settle (dano letal); na mesa do teste, sai aqui
        }],
        // Os dois gatilhos de morrer vão juntos à pilha; o do Cordial fica no topo (o primeiro da lista, como a mesa mostra a
        // pilha) e resolve primeiro.
        [800, () => {
          held().cordialCard = me().battlefield.find((x: any) => x.name === 'Cordial Vampire');
          held().cordialTrigger = pushTrigger(held().cordialCard, CORDIAL_TEXT);
          held().artistTrigger = pushTrigger(held().artist, BLOOD_ARTIST_TEXT, { cards: [], players: [OPP] });
        }],
        [1100, () => { resolveTrigger(held().cordialCard, held().cordialTrigger, () => addCounter(vampires(), 'P1P1')); }],
        [1100, () => {
          resolveTrigger(held().artist, held().artistTrigger, () => {
            const o = opp(), a = held().artist;
            o.life -= 1;
            lab.emit('life-changed', { actor: o.id, delta: -1, loss: true, card: structuredClone(a), sourceId: a.id });
            lab.lifeChange(ME, 1);
          });
        }],
        [1200, endCombat],
      ],
    },
  };
}
