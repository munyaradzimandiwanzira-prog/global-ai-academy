/**
 * Block Studio's characters and backdrops: the Kids Zone's own original art (KidsArt), never
 * characters from other products. Backdrops are drawn on a canvas.
 */
export interface Character { id: string; name: string; radius: number }
/** radius: half the drawn size at 100% (the art is drawn 96 px tall at 100%). */
export const CHARACTERS: Character[] = [
  { id: 'zuva', name: 'Zuva', radius: 44 }, { id: 'lion', name: 'Lion', radius: 44 }, { id: 'turtle', name: 'Tortoise', radius: 40 },
  { id: 'elephant', name: 'Elephant', radius: 44 }, { id: 'giraffe', name: 'Giraffe', radius: 44 }, { id: 'rhino', name: 'Rhino', radius: 44 },
  { id: 'mango', name: 'Mango', radius: 34 }, { id: 'bug', name: 'Bug', radius: 38 }, { id: 'snake', name: 'Snake', radius: 40 },
  { id: 'sun', name: 'Sun', radius: 44 }, { id: 'bulb', name: 'Bulb', radius: 40 }, { id: 'trophy', name: 'Trophy', radius: 40 },
  { id: 'linebot', name: 'Line Bot', radius: 40 }, { id: 'computer', name: 'Computer', radius: 42 }, { id: 'tree', name: 'Tree', radius: 44 },
];
export const character = (id: string) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]!;

export const BACKDROPS = [
  { id: 'white', name: 'plain' }, { id: 'grid', name: 'x-y grid' }, { id: 'sky', name: 'blue sky' }, { id: 'savanna', name: 'savanna sunset' },
  { id: 'night', name: 'night sky' }, { id: 'stone', name: 'stone wall' }, { id: 'lake', name: 'lake' },
] as const;
export type BackdropId = (typeof BACKDROPS)[number]['id'];
