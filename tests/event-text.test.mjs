import test from 'node:test';
import assert from 'node:assert/strict';
const { eventDescription, targetsDescription, frameCard } = await import('../src/ui/eventText.ts');

const cards = { 10: { id: 10, name: 'Grizzly Bears', creature: true }, 11: { id: 11, name: 'Forest', land: true } };
const view = {
  state: () => ({ you: 0, players: [{ id: 0, name: 'Você' }, { id: 1, name: 'Ana' }] }),
  label: c => c.name,
  findCard: id => cards[id],
  ptName: name => (name === 'Shock' ? 'Choque' : undefined),
};

test('plays and casts say who did it and, in the history, where the card came from and what it targets', () => {
  assert.equal(eventDescription(view, { type: 'land-played', actor: 1, card: { name: 'Forest' } }), 'Ana jogou Forest.');
  const cast = { type: 'spell-cast', actor: 1, card: { name: 'Shock' }, from: 'Graveyard', targets: { players: [0], cards: [10] } };
  assert.equal(eventDescription(view, cast), 'Ana conjurou Shock.');
  assert.equal(eventDescription(view, cast, true), 'Ana conjurou Shock do cemitério em você e Grizzly Bears.');
});

test('mill lists the cards and the source in Portuguese; attacks say who is attacked and with how many', () => {
  const mill = { type: 'mill', actor: 1, sourceName: 'Shock', milled: [{ name: 'Forest' }, { name: 'Island' }] };
  assert.equal(eventDescription(view, mill), 'Ana moeu 2 cartas com Choque: Forest e Island.');
  assert.equal(eventDescription(view, { type: 'attackers', actor: 0, targets: { players: [1] }, cards: [10, 12] }), 'Você ataca Ana com 2 criaturas.');
});

test('damage, prevented damage and unknown events read naturally', () => {
  assert.equal(eventDescription(view, { type: 'damage', delta: -3, targets: { players: [1] }, card: { name: 'Shock' } }), 'Ana sofreu 3 de dano de Shock.');
  assert.equal(eventDescription(view, { type: 'damage', delta: -2, prevented: true, targets: { cards: [10] } }), 'Escudo preveniu 2 de dano a Grizzly Bears.');
  assert.equal(eventDescription(view, { type: 'whatever' }), 'O jogo avançou.');
});

test('targets of a stack item and cards that already left the battlefield', () => {
  assert.equal(targetsDescription(view, { cards: [10], players: [1] }), 'Alvos: Grizzly Bears, Ana');
  assert.equal(targetsDescription(view, undefined), '');
  const gone = { id: 99, name: 'Llanowar Elves' };
  assert.equal(frameCard(99, { frame: { players: [{ battlefield: [gone] }], stack: [] } }), gone);
});

test('ninjutsu and sneak say the attacker went back as a cost and whose place the ninja took', () => {
  const left = eventDescription(view, { type: 'left', actor: 1, card: { name: 'Slither Blade' }, from: 'Battlefield', to: 'Hand', reason: 'ninjutsu', swapFor: 12 });
  assert.match(left, /^Ninjutsu: Slither Blade volta para a mão/);
  const entered = eventDescription(view, { type: 'entered', actor: 1, card: { name: 'Ninja of the Deep Hours' }, from: 'Hand', to: 'Battlefield', reason: 'ninjutsu', swapWith: 10, swapName: 'Slither Blade' });
  assert.match(entered, /^Ninjutsu: Ninja of the Deep Hours entra atacando no lugar de Slither Blade/);
  assert.match(eventDescription(view, { type: 'entered', actor: 1, card: { name: 'Donatello, Gadget Master' }, from: 'Stack', reason: 'sneak', swapName: 'Shock' }), /^Sneak: .* no lugar de Choque/);
});

test('ward says whose protection triggered and, when it resolves, whether it countered or the cost was paid', () => {
  const ward = { type: 'ability-activated', actor: 0, trigger: true, ward: true, card: { name: 'Aboleth Spawn' }, wardAgainst: 5 };
  assert.equal(eventDescription(view, ward), 'Proteção contra alvos de Aboleth Spawn.');
  assert.equal(eventDescription(view, { ...ward, type: 'resolved', held: true }), 'Proteção contra alvos de Aboleth Spawn: anulou o efeito.');
  assert.equal(eventDescription(view, { ...ward, type: 'resolved', held: false }), 'Proteção contra alvos de Aboleth Spawn: custo pago.');
});

test('blocked says which permanent stopped what, with "você" for whoever is playing', () => {
  const by = { name: 'Solemnity' };
  assert.equal(eventDescription(view, { type: 'blocked', blocked: 'counters', counter: 'P1P1', card: by, targets: { cards: [10], players: [] }, affected: ['Grizzly Bears'] }),
    'Solemnity impediu os marcadores +1/+1 em Grizzly Bears.');
  assert.equal(eventDescription(view, { type: 'blocked', blocked: 'search', card: { name: 'Stranglehold' }, targets: { cards: [], players: [0] }, affected: ['Kassio'] }),
    'Stranglehold impediu que você buscasse no grimório.');
  assert.equal(eventDescription(view, { type: 'blocked', blocked: 'life', card: { name: 'Erebos' }, targets: { cards: [], players: [1] }, affected: ['Ana'] }),
    'Erebos impediu que Ana ganhasse vida.');
  assert.equal(eventDescription(view, { type: 'blocked', blocked: 'trigger', card: { name: 'Torpor Orb' }, targets: { cards: [10, 11], players: [] }, affected: ['Grizzly Bears', 'Shock'] }),
    'Torpor Orb impediu as habilidades disparadas de Grizzly Bears e Choque.');
});
