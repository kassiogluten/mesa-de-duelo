import '../../src/style.css';
import { createForgeTableView } from '../../src/ui/forgeTable';
const card = (id: number, name: string, controller: number, extra = {}) => ({ id, name, controller, tapped: false, token: false, manaCost: '{2}{G}', typeLine: 'Creature', creature: true, power: 3, toughness: 3, ...extra });
const names = ['Ana', 'Bruno', 'Carla', 'Diego'];
const ids = [10, 23, 36, 49];
const players = ids.map((id, seat) => ({ id, seat, name: names[seat], ai: false, life: 40 - seat * 3, library: 80, handCount: 7,
  hand: seat === 2 ? Array.from({length: 7}, (_, i) => card(300+i, ['Llanowar Elves','Forest','Sol Ring','Cultivate','Beast Within','Rampant Growth','Lightning Greaves'][i], id)) : [card(9000+seat, 'PRIVATE OPPONENT HAND', id)],
  battlefield: [card(100+seat, 'Llanowar Elves', id), card(200+seat, 'Forest', id, {creature:false,land:true,typeLine:'Basic Land — Forest',manaCost:''})],
  graveyard: [card(400+seat, 'Cultivate', id)], exile: [], pool: {},
  commandZone: [card(500+seat, 'Ghalta, Primal Hunger', id)], commanders: [{id:500+seat, name:'Ghalta, Primal Hunger',casts:seat,tax:seat*2}],
  commanderDamage: ids.map((_, index) => ({commanderId:500+index, damage:index===seat?0:index*4})), eliminated: false
}));
const state = { type:'state', config:{format:'commander', matchLength:'bo1',playerCount:4}, you:36, players, turn:5,phase:'MAIN1',activePlayer:36,gameOver:false,log:[],decks:[],stack:[],combat:[],castable:[502],input:{gen:91,priority:true,message:'',ok:{label:'OK',enabled:true},cancel:{label:'',enabled:false},selectable:[],actionable:[502]},events:[] };
const messages: unknown[] = [];
const client = { state, connected:true, send:(message:unknown)=>messages.push(message) };
const view = createForgeTableView(document.querySelector('#table')!, {onExit(){},onRematch(){}});
view.attach(client as any, []);view.render();
Object.assign(window, {fixture:{state,client,view,messages,render:()=>view.render(),attack(){state.phase='COMBAT_DECLARE_ATTACKERS';Object.assign(state.input,{priority:false,attacking:{attackers:[102],defenders:[{id:10,kind:'player'},{id:23,kind:'player'},{id:49,kind:'player'}],legalAssignments:[{attacker:102,defenders:[{id:10,kind:'player'},{id:23,kind:'player'},{id:49,kind:'player'}]}]}});view.render();}}});

Object.assign((window as any).fixture, {
  /** Telepathy de Carla (você): a mão de cada oponente fica revelada; o selo da mão de cada um abre a galeria. */
  revealedHand(on = true) {
    const hands = [['Swords to Plowshares','Sol Ring','Command Tower','Rhystic Study','Cyclonic Rift','Smothering Tithe','Arcane Signet'],['Counterspell','Island','Mystic Remora'],[],['Lightning Bolt','Mountain','Blasphemous Act','Chaos Warp','Dockside Extortionist']];
    state.players.forEach((p:any,seat)=>{ if(p.id===state.you)return; if(!on){delete p.revealedHand;return;} p.revealedHand=hands[seat].map((name,i)=>card(700+seat*10+i,name,p.id,{creature:false,typeLine:'Card',manaCost:''})); p.handCount=hands[seat].length; });
    view.render();
  },
  /** Curator of Destinies com três oponentes: escolher qual deles decide a pilha (só jogadores na mesa). */
  chooser() { Object.assign(state.input, {priority:false,message:'Seletor:',card:card(600,'Curator of Destinies',36,{manaCost:'{4}{U}{U}',typeLine:'Creature — Sphinx',power:5,toughness:5}),selectablePlayers:ids.filter(id=>id!==36),actionable:[],ok:{label:'OK',enabled:false},cancel:{label:'',enabled:false}}); view.render(); },
  opening() { Object.assign(state.input, {opening:'starting-player',priority:false,selectablePlayers:ids,actionable:[],ok:{label:'',enabled:false},cancel:{label:'',enabled:false}}); view.render(); },
  /** O d6 de quem começa (item 112): Bruno e Carla (você) empatam no 6, desempatam e Carla escolhe quem começa. */
  startingRoll() {
    const s = state as any;
    s.matchId = 'dados'; s.turn = 0; s.activePlayer = null; s.phase = null;
    s.events = [{ seq: 1, stateVersion: 1, type: 'starting-roll', actor: 36, rolls: [
      [{player:10,roll:3},{player:23,roll:6},{player:36,roll:6},{player:49,roll:2}], [{player:23,roll:2},{player:36,roll:5}]] }];
    s.eventCursor = 1;
    (window as any).fixture.opening();
  },
  stress() {
    const names = ['Llanowar Elves','Elvish Mystic','Fyndhorn Elves','Birds of Paradise','Elvish Visionary','Sakura-Tribe Elder','Wood Elves','Reclamation Sage','Eternal Witness','Solemn Simulacrum','Beast Whisperer','Llanowar Visionary','Ghalta, Primal Hunger','Garruk’s Packleader','Terastodon','Acidic Slime','Avenger of Zendikar','Rampaging Baloths','Scavenging Ooze','Tireless Tracker','Courser of Kruphix','Lotus Cobra'];
    state.players.filter(p=>p.id!==state.you).forEach(p=>{p.battlefield=[...names.map((name,i)=>card(10000+p.id*100+i,name,p.id)),...Array.from({length:12},(_,i)=>card(20000+p.id*100+i,'Saproling',p.id,{token:true,power:1,toughness:1})),...Array.from({length:8},(_,i)=>card(30000+p.id*100+i,'Forest',p.id,{land:true,creature:false,typeLine:'Basic Land — Forest',manaCost:''}))];}); view.render();
  },
  /** Companheiro: o seu (Carla) aceso para ir à mão por {3}, ou apagado; o do Bruno, só para ver. */
  companion(playable = true) {
    const lurrus = card(800, 'Lurrus of the Dream-Den', 36, {manaCost:'{1}{W/B}{W/B}',typeLine:'Legendary Creature — Cat Nightmare',power:3,toughness:2});
    Object.assign(state.players[2]!, {companion: lurrus});
    Object.assign(state.players[1]!, {companion: card(801, 'Kaheera, the Orphanguard', 23, {manaCost:'{3}{G/W}{G/W}',typeLine:'Legendary Creature — Cat Beast',power:3,toughness:2})});
    state.castable = playable ? [502, 800] : [502]; state.input.actionable = playable ? [502, 800] : [502];
    view.render();
  },
  /** Alerta de espera demorada: a mesa espera `player` há `ms`, num estado novo como o da ponte. */
  wait(player:number, ms:number, kind='priority') { (client as any).state = {...state, waiting:[{player, kind, ms}]}; view.render(); }
});
// Alerta de espera demorada: ?cenario=espera&quem=23&ms=310000 (36 é você).
const q = new URLSearchParams(location.search);
if (q.get('cenario') === 'espera') (window as any).fixture.wait(Number(q.get('quem') ?? 23), Number(q.get('ms') ?? 310000));

/**
 * Chat da partida: Carla (você, assento 2) com Ana e Bruno na conversa, Bruno silenciado e Diego sem conta. O envio
 * volta como o servidor devolveria; `open` abre o painel.
 */
Object.assign((window as any).fixture, {
  chat(open = true) {
    const s = state as any;
    s.room = { code: 'CHAT', seat: 2, token: 't', started: true, config: s.config, players: names.map((name, seat) => ({ name, connected: true, rematch: false, seat, playerId: ids[seat] })) };
    let id = 0;
    client.send = (message: any) => {
      messages.push(message);
      if (message.type === 'chat') setTimeout(() => view.chat.message({ seat: 2, id: ++id, text: message.text, phrase: message.phrase, reaction: message.reaction }));
      return messages.length;
    };
    view.render();
    view.chat.state({ on: true, blocked: false, seats: [0, 1, 2], muted: [1] });
    view.chat.message({ seat: 0, id: ++id, phrase: 'gl' });
    view.chat.message({ seat: 2, id: ++id, text: 'Valeu! Boa partida pra vocês também' });
    view.chat.message({ seat: 0, id: ++id, text: 'Esse Ghalta veio cedo demais 😅' });
    view.chat.message({ seat: 0, id: ++id, reaction: 'fire' });
    if (open) root().querySelector<HTMLElement>('[data-ui="chat"]')?.click();
  },
  /** Mensagem que chega de outro jogador, com o balão junto do retrato. */
  chatFrom(seat: number, text: string) { view.chat.message({ seat, id: Date.now(), text }); },
});
const root = () => document.querySelector<HTMLElement>('#table')!;
