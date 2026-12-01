// Y'shtola, Night's Blessed (deck Herdeiros e Feitiçaria): o tutorial do gatilho ao conjurar na mesa de 4 (yshtolaTutorial),
// o "cuidado" com o que não dispara (yshtolaCaution) e as mecânicas e sinergias (yshtolaMecanicas).
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard, type Step } from './kit';

export const HANDS = {
  // Os terrenos dos turnos 2 e 3 na frente (a Ilha primeiro), as três mágicas que a partida conjura e duas que ficam. No
  // "cuidado", a mágica barata e a criatura na frente.
  yshtola: [land('Island'), land('Swamp'), ['Propaganda', 'Enchantment', '{2}{U}'], ['Vindicate', 'Sorcery', '{1}{W}{B}'], ['Exsanguinate', 'Sorcery', '{X}{B}{B}'],
    ['Swords to Plowshares', 'Instant', '{W}'], ['Baleful Strix', 'Artifact Creature — Bird', '{U}{B}', [1, 1]]],
  yshtolaCaution: [['Arcane Signet', 'Artifact', '{2}'], ['Archmage Emeritus', 'Creature — Human Wizard', '{2}{U}{U}', [2, 2]], ['Swords to Plowshares', 'Instant', '{W}'],
    ['Baleful Strix', 'Artifact Creature — Bird', '{U}{B}', [1, 1]], ['Vindicate', 'Sorcery', '{1}{W}{B}'], ['Exsanguinate', 'Sorcery', '{X}{B}{B}']],
  /** Mecânicas e sinergias: o Snuff Out na frente e mais cards do Herdeiros e Feitiçaria (o Curiosity fica no campo, não na mão). */
  yshtolaMecanicas: [['Snuff Out', 'Instant', '{3}{B}'], ['Exsanguinate', 'Sorcery', '{X}{B}{B}'], ['Vindicate', 'Sorcery', '{1}{W}{B}'], ['Void Rend', 'Instant', '{W}{U}{B}'], land('Island')],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  tutorial: [['yshtolaTutorial', "Tutorial da Y'shtola (gatilho ao conjurar, mesa de 4)"], ['yshtolaCaution', "Y'shtola: criatura e mágica barata não disparam"],
    ['yshtolaMecanicas', "Mecânicas da Y'shtola: Propaganda, Snuff Out e Curiosity (mesa de 4)"]],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, ME, OPP, held, basic, put, resolve, spellCard, me, opp, opponents, tapLands, creatureCard, stageFor, fromHand, toHand, landDrop,
    toCommandZone, onField, after, payWith, castCommander, castCreature, nextTurn, main } = kit;

  // Uma partida só, mesa de 4 (?jogadores=4), deck Herdeiros e Feitiçaria. A Y'shtola começa na zona de comando e os
  // três oponentes com 40. Turno 1 (cinco terrenos): a Y'shtola é conjurada ({1}{W}{U}{B}) e chega ao campo. Turno 2
  // (seis terrenos): Propaganda ({2}{U}); o gatilho ao conjurar sobe em cima dela e resolve primeiro (−2 em cada
  // oponente, 38, e +2 para você, 42); com a Propaganda ainda na pilha, o oponente responde com Counterspell e ela é
  // anulada. Depois Vindicate ({1}{W}{B}) na criatura do oponente: o gatilho de novo (36, 44). Na etapa final, cada
  // oponente perdeu 4 no turno: o gatilho de compra põe um card na sua mão. Turno 3 (sete terrenos): Exsanguinate com
  // X = 5 ({5}{B}{B}, valor de mana 7 na pilha): o gatilho (34, 46) e o Exsanguinate (−5 em cada um, 29, e +15, 61);
  // na etapa final, a compra de novo.
  const CAST_TEXT = "Whenever you cast a noncreature spell with mana value 3 or greater, Y'shtola deals 2 damage to each opponent and you gain 2 life.";
  const DRAW_TEXT = 'At the beginning of each end step, if a player lost 4 or more life this turn, you draw a card.';
  const yshtolaCard = () => creatureCard("Y'shtola, Night's Blessed", 2, 4, '{1}{W}{U}{B}', 'Legendary Creature — Cat Warlock', ['VIGILANCE'],
    { commander: true, text: `Vigilance\n${DRAW_TEXT}\n${CAST_TEXT}` });
  const libCard = (name: string, typeLine: string, manaCost: string) => ({ id: lab.newId(), controller: ME, ...lab.card(name, { typeLine, manaCost }) });
  /** Uma mágica que não é criatura, da mão para a pilha (com o alvo e o X, se houver), guardada em `key`. */
  function castSpell(key: string, name: string, typeLine: string, manaCost: string, text: string, targets?: () => { cards: number[]; players: number[] }, x?: number): Step {
    return [0, () => {
      fromHand(name);
      const c = spellCard(name, typeLine, manaCost, text), t = targets?.(), id = lab.newId();
      held()[key] = c; held()[`${key}Stack`] = id;
      lab.state().stack.unshift({ id, text, kind: 'spell', source: structuredClone(c), controller: ME, ...(t ? { targets: t } : {}), ...(x !== undefined ? { cast: { x } } : {}) });
      lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: ME, from: 'Hand', to: 'Stack', stackId: id, ...(t ? { targets: t } : {}), ...(x !== undefined ? { x } : {}) });
    }];
  }
  /**
   * Gatilho da Y'shtola: entra no topo da pilha (o primeiro item é o topo, o que resolve primeiro) e, `resolveIn` ms
   * depois, resolve e roda `then`.
   */
  function trigger(wait: number, text: string, then: () => void, resolveIn = 1000): Step[] {
    return [
      [wait, () => {
        const c = held().cmd, id = lab.newId(); held().triggerStack = id;
        lab.state().stack.unshift({ id, text, kind: 'trigger', source: structuredClone(c), controller: ME });
        lab.emit('ability-activated', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, text, stackId: id, to: 'Stack' });
      }],
      [resolveIn, () => {
        const s = lab.state(), c = held().cmd, id = held().triggerStack; s.stack = s.stack.filter((x: any) => x.id !== id);
        then();
        lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, stackId: id, from: 'Stack', to: 'Battlefield' });
      }],
    ];
  }
  /**
   * O gatilho ao conjurar: sobe em cima da mágica e, ao resolver, 2 de dano em cada oponente e você ganha 2. Um
   * oponente de cada vez, com a vida caindo em cada um: danos seguidos da mesma fonte saem juntos na mesa, mas com o
   * selo "Dividido", e aqui o dano não é dividido.
   */
  const castTrigger = (wait: number): Step[] => trigger(wait, CAST_TEXT, () => {
    const y = held().cmd;
    for (const p of opponents()) { lab.damage(y, { player: p.id }, 2); lab.settle(); }
    lab.lifeChange(ME, 2);
  });
  /** A etapa final: alguém perdeu 4 ou mais no turno, e o gatilho de compra da Y'shtola põe `card` na sua mão. */
  const endStepDraw = (wait: number, card: () => any): Step[] => [
    [wait, () => { lab.state().phase = 'END_OF_TURN'; }],
    ...trigger(600, DRAW_TEXT, () => { me().library--; toHand(card()); lab.emit('draw', { actor: ME }); }),
  ];
  /** O começo da partida: cinco terrenos, a Y'shtola na zona de comando, os três oponentes com 40 e a mão do deck. */
  function setup() {
    stageFor(HANDS.yshtola, [() => basic('Plains'), () => basic('Island'), () => basic('Swamp'), () => basic('Swamp'), () => basic('Plains')],
      [() => basic('Island'), () => basic('Island'), () => basic('Island'), 'big'], [40, 40]);
    for (const p of opponents()) p.life = 40;
    me().library = 92;
    toCommandZone(yshtolaCard(), 0);
    lab.state().turn = 1; // o seu turno 1, 2 e 3 no marcador, como no roteiro (e igual a cada vez que a jogada roda)
  }
  /**
   * 4,5 s depois do último passo (a cauda da gravação é de 4 s, `--tail 4000`), a mesa volta ao começo: o ensaio do
   * gravador acaba na mesa do começo, e o clipe não abre com o fim da partida anterior. Só na página e se nenhuma outra
   * jogada começou no meio.
   */
  const backToStart = (reset: () => void): Step => [0, () => {
    const run = held();
    if (globalThis.document) window.setTimeout(() => { if (held() === run) { reset(); lab.flush(); } }, 4500);
  }];

  return {
    yshtolaTutorial: {
      note: "Tutorial da Y'shtola (mesa de 4): turno 1, a Y'shtola conjurada da zona de comando; turno 2, Propaganda com o gatilho ao conjurar em cima (−2 em cada oponente, +2 para você) e o Counterspell do oponente anulando a Propaganda, Vindicate com o gatilho de novo (36) e, na etapa final, o gatilho de compra; turno 3, Exsanguinate com X = 5: o gatilho (34) e −5 em cada oponente (29), você com 61, e a compra de novo. 4,5 s depois, a mesa volta ao começo.",
      steps: [
        [0, setup],
        // ---- turno 1: a Y'shtola da zona de comando ({1}{W}{U}{B})
        ...payWith(['Plains', 'Island', 'Swamp', 'Swamp'], '{1}{W}{U}{B}', 800, 300),
        ...castCommander(1300),
        // ---- turno 2: Ilha, Propaganda (gatilho: 38), Counterspell do oponente, Vindicate (gatilho: 36), compra na etapa final
        [1200, () => { nextTurn(); }], [400, main],
        [400, landDrop],
        ...payWith(['Island', 'Island', 'Plains'], '{2}{U}', 500, 300),
        castSpell('propaganda', 'Propaganda', 'Enchantment', '{2}{U}', "Creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you."),
        ...castTrigger(650),
        // O gatilho já resolveu e a Propaganda continua na pilha: o oponente responde com Counterspell nela.
        [3300, () => {
          for (const x of opp().battlefield.filter((y: any) => y.name === 'Island').slice(0, 2)) x.tapped = true;
          const c = spellCard('Counterspell', 'Instant', '{U}{U}', 'Counter target spell.', OPP), id = lab.newId(), targets = { cards: [held().propaganda.id], players: [] };
          held().counter = c; held().counterStack = id;
          lab.state().stack.unshift({ id, text: c.text, kind: 'spell', source: structuredClone(c), controller: OPP, targets });
          lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: OPP, from: 'Hand', to: 'Stack', stackId: id, targets });
        }],
        [1400, () => {
          const p = held().propaganda, s = lab.state();
          resolve(held().counter, held().counterStack);
          s.stack = s.stack.filter((x: any) => x.id !== held().propagandaStack);
          me().graveyard.push(p);
          lab.emit('countered', { card: structuredClone(p), sourceId: p.id, actor: ME, stackId: held().propagandaStack, from: 'Stack', to: 'Graveyard' });
        }],
        ...payWith(['Plains', 'Swamp', 'Swamp'], '{1}{W}{B}', 900, 300),
        castSpell('vindicate', 'Vindicate', 'Sorcery', '{1}{W}{B}', 'Destroy target permanent.', () => {
          held().victim = opp().battlefield.find((x: any) => x.creature);
          return { cards: held().victim ? [held().victim.id] : [], players: [] };
        }),
        ...castTrigger(650),
        [3300, () => {
          const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().vindicateStack);
          if (held().victim) lab.leave(held().victim, 'Graveyard', 'destroyed', { stackId: held().vindicateStack, sourceName: 'Vindicate' });
          resolve(held().vindicate, held().vindicateStack);
        }],
        ...endStepDraw(1000, () => libCard('Dig Through Time', 'Instant', '{6}{U}{U}')),
        // ---- turno 3: Pântano, Exsanguinate com X = 5 (valor de mana 7): gatilho (34) e −5 em cada oponente (29), +15 (61)
        // Os turnos dos oponentes passaram no meio: as Ilhas do Counterspell estão desviradas de novo.
        [1300, () => { for (const x of opp().battlefield) x.tapped = false; nextTurn(); }], [400, main],
        [400, landDrop],
        ...payWith(['Swamp', 'Swamp', 'Swamp', 'Plains', 'Island', 'Plains', 'Island'], '{5}{B}{B}', 500, 250),
        castSpell('exsanguinate', 'Exsanguinate', 'Sorcery', '{X}{B}{B}', 'Each opponent loses X life. You gain life equal to the life lost this way.', undefined, 5),
        ...castTrigger(900),
        [3400, () => {
          const c = held().exsanguinate, id = held().exsanguinateStack, s = lab.state();
          s.stack = s.stack.filter((x: any) => x.id !== id);
          // A vida dos três cai de uma vez (o quadro de cada evento já mostra os três), e você ganha o que eles perderam.
          const losers = opponents();
          for (const p of losers) p.life -= 5;
          for (const p of losers) lab.emit('life-changed', { actor: p.id, delta: -5, loss: true, card: structuredClone(c), sourceId: c.id });
          me().life += 5 * losers.length;
          lab.emit('life-changed', { actor: ME, delta: 5 * losers.length, card: structuredClone(c), sourceId: c.id });
          me().graveyard.push(c);
          lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, stackId: id, from: 'Stack', to: 'Graveyard' });
        }],
        ...endStepDraw(3000, () => libCard('Lingering Souls', 'Sorcery', '{2}{W}')),
        backToStart(setup),
      ],
    },
    yshtolaCaution: (() => {
      const signet = () => ({ id: lab.newId(), controller: ME, ...lab.card('Arcane Signet', { typeLine: 'Artifact', manaCost: '{2}', artifact: true, text: "{T}: Add one mana of any color in your commander's color identity." }) });
      const archmage = () => creatureCard('Archmage Emeritus', 2, 2, '{2}{U}{U}', 'Creature — Human Wizard', [], { text: 'Magecraft — Whenever you cast or copy an instant or sorcery spell, draw a card.' });
      function setupCaution() {
        stageFor(HANDS.yshtolaCaution, [() => basic('Plains'), () => basic('Island'), () => basic('Swamp'), () => basic('Island'), () => basic('Swamp'), () => basic('Island')],
          [() => basic('Island'), () => basic('Island'), 'big'], [40, 40]);
        for (const p of opponents()) p.life = 40;
        me().library = 92;
        held().cmd = onField(yshtolaCard());
        lab.state().turn = 2;
      }
      return {
        note: "Cuidado (tutorial da Y'shtola, mesa de 4): com a Y'shtola em campo, o Arcane Signet (valor de mana 2) e o Archmage Emeritus (criatura, valor de mana 4) são conjurados e nada acontece: sem gatilho, a vida dos oponentes fica em 40. 4,5 s depois, a mesa volta ao começo.",
        steps: [
          [0, setupCaution],
          [600, () => { tapLands(2); }],
          ...after(150, castCreature(signet, 'signet', 'Hand', 900)),
          [800, () => { tapLands(4); }],
          ...after(150, castCreature(archmage, 'archmage', 'Hand', 1000)),
          backToStart(setupCaution),
        ],
      };
    })(),
    // ------------------------------------------------ mecânicas e sinergias da Y'shtola (mesa de 4)
    // A Y'shtola já em campo (taxa +2) com Curiosity anexada, a Propaganda e seis terrenos (dois Pântanos: o Snuff Out só sai
    // pela vida com um Pântano em campo). O Snuff Out é conjurado pagando 4 de vida (40 → 36), na criatura do Oponente 1; o
    // gatilho da Y'shtola (valor de mana 4) sobe por cima e resolve: 2 de dano em cada oponente (38) e +2 para você (38). O
    // Curiosity dispara uma vez por oponente atingido (três na mesa de 4, um na de 2): um card cada. O Snuff Out resolve e
    // destrói a criatura. Na etapa final, você perdeu 4 no turno: o gatilho de compra põe o quarto card na mão. Nenhuma mana.
    yshtolaMecanicas: (() => {
      const SNUFF_TEXT = "If you control a Swamp, you may pay 4 life rather than pay this spell's mana cost.\nDestroy target nonblack creature. It can't be regenerated.";
      const CURIOSITY_TEXT = 'Whenever enchanted creature deals damage to an opponent, you may draw a card.';
      const PROPAGANDA_TEXT = "Creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you.";
      /** O que o Curiosity compra, na ordem (um por oponente atingido). */
      const CURIOSITY_DRAWS: [string, string, string][] = [['Dig Through Time', 'Instant', '{6}{U}{U}'], ['Syphon Mind', 'Sorcery', '{3}{B}'], ['Lingering Souls', 'Sorcery', '{2}{W}']];
      function setupMecanicas() {
        stageFor(HANDS.yshtolaMecanicas, [() => basic('Plains'), () => basic('Island'), () => basic('Swamp'), () => basic('Plains'), () => basic('Island'), () => basic('Swamp'),
          () => lab.card('Propaganda', { typeLine: 'Enchantment', manaCost: '{2}{U}', text: PROPAGANDA_TEXT })],
          [() => basic('Forest'), () => basic('Forest'), () => basic('Forest'), () => ({ ...creatureCard('Vizier of the Menagerie', 3, 4, '{3}{G}', 'Creature — Snake Cleric'), controller: OPP })], [40, 40]);
        for (const p of opponents()) p.life = 40;
        me().library = 92;
        held().cmd = onField(yshtolaCard());
        held().curiosity = put('me', { ...lab.card('Curiosity', { typeLine: 'Enchantment — Aura', manaCost: '{U}', text: `Enchant creature\n${CURIOSITY_TEXT}` }), attachedTo: held().cmd.id });
        held().victim = opp().battlefield.find((x: any) => x.name === 'Vizier of the Menagerie');
        const s = lab.state(); s.turn = 5; s.activePlayer = ME; s.phase = 'MAIN1';
      }
      return {
        note: "Mecânicas da Y'shtola (mesa de 4): com a Y'shtola (Curiosity anexada) e a Propaganda em campo, o Snuff Out é conjurado pagando 4 de vida; o gatilho da Y'shtola causa 2 em cada oponente e você ganha 2; o Curiosity compra um card por oponente atingido; o Snuff Out destrói a criatura e, na etapa final, a compra da Y'shtola (você perdeu 4). 4,5 s depois, a mesa volta ao começo.",
        steps: [
          [0, setupMecanicas],
          // Snuff Out pago com 4 de vida (há Pântano em campo): nenhum terreno vira.
          [900, () => {
            fromHand('Snuff Out');
            const c = spellCard('Snuff Out', 'Instant', '{3}{B}', SNUFF_TEXT), id = lab.newId(), targets = { cards: [held().victim.id], players: [] };
            held().snuff = c; held().snuffStack = id;
            lab.state().stack.unshift({ id, text: SNUFF_TEXT, kind: 'spell', source: structuredClone(c), controller: ME, targets });
            lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: ME, from: 'Hand', to: 'Stack', stackId: id, targets });
            me().life -= 4;
            lab.emit('life-changed', { actor: ME, delta: -4, loss: true, card: structuredClone(c), sourceId: c.id });
          }],
          // O gatilho da Y'shtola por cima do Snuff Out: 2 em cada oponente, +2 para você.
          ...castTrigger(700),
          // Os gatilhos do Curiosity, um por oponente atingido, vão juntos à pilha (por cima do Snuff Out) e resolvem um a um,
          // depois que a mesa mostra o dano nos três retratos e a sua vida subindo.
          [3300, () => {
            const c = held().curiosity;
            held().curiosityStack = opponents().map(() => {
              const id = lab.newId();
              lab.state().stack.unshift({ id, text: CURIOSITY_TEXT, kind: 'trigger', source: structuredClone(c), controller: ME });
              lab.emit('ability-activated', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, text: CURIOSITY_TEXT, stackId: id, to: 'Stack' });
              return id;
            });
          }],
          ...CURIOSITY_DRAWS.map(([name, typeLine, manaCost], i): Step => [i ? 1000 : 1200, () => {
            const id = held().curiosityStack?.[i]; if (id === undefined) return;
            const s = lab.state(), c = held().curiosity; s.stack = s.stack.filter((x: any) => x.id !== id);
            me().library--; toHand(libCard(name, typeLine, manaCost)); lab.emit('draw', { actor: ME });
            lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, stackId: id, from: 'Stack', to: 'Battlefield' });
          }]),
          // O Snuff Out resolve: a criatura do Oponente 1 é destruída.
          [1400, () => {
            const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().snuffStack);
            lab.leave(held().victim, 'Graveyard', 'destroyed', { stackId: held().snuffStack, sourceName: 'Snuff Out' });
            resolve(held().snuff, held().snuffStack);
          }],
          // Etapa final: você perdeu 4 no turno; a compra da Y'shtola.
          ...endStepDraw(1600, () => libCard('Sublime Epiphany', 'Instant', '{4}{U}{U}')),
          backToStart(setupMecanicas),
        ],
      };
    })(),
  };
}
