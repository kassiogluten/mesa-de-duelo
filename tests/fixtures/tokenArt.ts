// Arte das fichas do laboratório no Scryfall: como na partida, ficha não é achada pelo nome, então a imagem vai pronta (o `image` que a ponte manda).

/** Uma impressão de cada ficha usada nas páginas de teste, pelo nome da ficha. */
export const TOKEN_ART: Record<string, string> = {
  Goblin: 'https://cards.scryfall.io/normal/front/c/d/cd6cd0d3-7973-49e6-9c1c-6f516a5d5fe5.jpg',
  Vampire: 'https://cards.scryfall.io/normal/front/5/d/5d328599-b5c8-4cf7-9d62-fe8492e02f48.jpg',
  Soldier: 'https://cards.scryfall.io/normal/front/6/0/6007af81-4541-4b55-90ea-03d365362ae5.jpg',
  Spirit: 'https://cards.scryfall.io/normal/front/0/0/004f2ea4-0477-49b2-ad06-5aac7991103d.jpg',
  Squirrel: 'https://cards.scryfall.io/normal/front/f/d/fd0474f3-682d-4c6d-b902-84f3250aa269.jpg',
  Saproling: 'https://cards.scryfall.io/normal/front/0/b/0bf3d41e-cd0a-46bd-8b89-8855906ea6b5.jpg',
  Treasure: 'https://cards.scryfall.io/normal/front/c/8/c860c832-ab9d-4618-9d7b-6e9e2807c885.jpg',
  Clue: 'https://cards.scryfall.io/normal/front/2/4/24c80ef6-747d-47b7-8e1f-148f5dfacc32.jpg',
  Food: 'https://cards.scryfall.io/normal/front/d/d/dd703147-f546-45af-8511-2d108afd0ad2.jpg',
  Blood: 'https://cards.scryfall.io/normal/front/6/b/6b563165-b97f-42c6-82a8-65d8ee69e381.jpg',
};

/** O `image` da ficha com esse nome, para espalhar na carta (`{ ...tokenImage('Goblin') }`); vazio se não houver. */
export const tokenImage = (name: string): { image?: string } => (TOKEN_ART[name] ? { image: TOKEN_ART[name] } : {});
