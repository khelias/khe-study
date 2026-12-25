/** Draft: the cast's names as sentences need them. */
import { member } from './cast';
import type { Part } from './pages';
import { GAITS } from './prints';

/** Whose: the form for "rebase jälg", and for one that is found. */
const WHOSE: Readonly<Record<string, string>> = {
  mouse: 'hiire',
  squirrel: 'orava',
  rabbit: 'jänese',
  woodpecker: 'rähni',
  fox: 'rebase',
  beaver: 'kopra',
  moose: 'põdra',
  owl: 'kaku',
  'flying-squirrel': 'lendorava',
  lynx: 'ilvese',
  frog: 'konna',
  hedgehog: 'siili',
  snail: 'teo',
  duck: 'pardi',
  bat: 'nahkhiire',
  bear: 'karu',
  wolf: 'hundi',
  boar: 'metssea',
  'roe-deer': 'metskitse',
  marten: 'metsnugise',
  tit: 'rasvatihase',
  bullfinch: 'leevikese',
  badger: 'mägra',
  'raccoon-dog': 'kähriku',
  otter: 'saarma',
  stoat: 'kärbi',
  mole: 'muti',
  'red-deer': 'punahirve',
  capercaillie: 'metsise',
  raven: 'ronga',
  jay: 'pasknääri',
  crane: 'sookure',
  cuckoo: 'käo',
  crossbill: 'käbilinnu',
  hawk: 'kanakulli',
  adder: 'rästiku',
  lizard: 'arusisaliku',
  ant: 'metsakuklase',
  ladybird: 'lepatriinu',
  butterfly: 'päevapaabusilma',
};
export const whose = (id: string): string => WHOSE[id]!;
export const large = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('et') + text.slice(1);
export const nameOf = (id: string): string => member(id).name;

/** What a part is called once it is known whose it is. */
export const partName = (part: Part, id: string): string =>
  ({
    family: `${whose(id)} pere`,
    track: GAITS[id]?.foot === 'sign' ? `${whose(id)} märgid` : `${whose(id)} jälje`,
    voice: `${whose(id)} hääle`,
    food: `${whose(id)} toidu`,
    home: `${whose(id)} kodu`,
    fact: `${whose(id)} kohta midagi põnevat`,
  })[part];
