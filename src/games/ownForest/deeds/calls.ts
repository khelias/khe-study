/** Draft: whose real voice there is, what an animal's call is named and when it is heard. Cut by `art/voices.py`. */
import lengths from './voices/voices.json';

interface Call {
  /** What it does, after its name: "hunt ulub". */
  does: string;
  says: string;
  /** Calls that are easily taken for one another. */
  like: 'howl' | 'bark' | 'song' | 'harsh';
  /** First and last month it calls so; whenever it is about when left out. */
  months?: readonly [first: number, last: number];
  source: string;
}

export const CALLS: Readonly<Record<string, Call>> = {
  wolf: {
    does: 'ulub',
    says: 'Nii kutsub ta oma karja kokku.',
    like: 'howl',

    source: 'https://docs.google.com/document/d/1MT82fB-nzTSAMJu43ba2RD1B6-bWL8pAxRYCF6HTCao/',
  },
  fox: {
    does: 'kiljub',
    says: 'Talvel, kui rebastel on pulmad, kostab kiljumine kaugele.',
    like: 'bark',

    source: 'https://bio.edu.ee/loomad/Imetajad/VULVUL2.htm',
  },
  moose: {
    does: 'oigab',
    says: 'Nii kutsub põdralehm sügisel pulli enda juurde.',
    like: 'bark',

    source: 'https://et.wikipedia.org/wiki/Põder',
  },
  bear: {
    does: 'möriseb',
    says: 'Nii ta hoiatab: ära tule lähemale!',
    like: 'bark',

    source: 'https://www.looduskalender.ee/n/node/8509',
  },
  lynx: {
    does: 'kräunub',
    says: 'Kõige rohkem teeb ta seda märtsis, kui ilvestel on pulmad.',
    like: 'bark',

    source: 'https://bio.edu.ee/loomad/Imetajad/FELLYN2.htm',
  },
  boar: {
    does: 'ruigab',
    says: 'Kui metssead tülitsevad, on nende ruigamist kaugele kuulda.',
    like: 'bark',

    source: 'https://sakala.postimees.ee/982382/metssead-havitavad-mulgimaa-maisipolde',
  },
  'roe-deer': {
    does: 'haugub',
    says: 'Nii hoiatab ta teisi kitsi.',
    like: 'bark',

    source: 'https://www.looduskalender.ee/n/node/2365',
  },
  'red-deer': {
    does: 'möirgab',
    says: 'Nii näitab hirvepull sügisel, kui tugev ta on.',
    like: 'bark',
    months: [9, 10],
    source: 'https://et.wikipedia.org/wiki/Punahirv',
  },
  squirrel: {
    does: 'kädistab',
    says: 'Nii tülitsevad isased oravad pulmade ajal.',
    like: 'harsh',

    source: 'https://www.looduskalender.ee/n/node/2156',
  },
  hedgehog: {
    does: 'puhib',
    says: 'Siilide pulmas tiirutab isane ümber emase ja emane puhib.',
    like: 'harsh',

    source: 'https://et.wikipedia.org/wiki/Siil',
  },
  owl: {
    does: 'huikab',
    says: 'Nii annab ta teistele teada: siin elan mina!',
    like: 'howl',

    source: 'https://www.looduskalender.ee/n/node/4161',
  },
  woodpecker: {
    does: 'trummeldab',
    says: 'Ta taob nokaga vastu puud, et teised kuuleksid: see mets on minu!',
    like: 'harsh',
    months: [1, 5],
    source: 'https://sakala.postimees.ee/235301/ule-linna-rahn-tekitas-voimsat-nokaporinat',
  },
  duck: {
    does: 'prääksub',
    says: 'Nii teeb emapart. Isapardi hääl on teistsugune.',
    like: 'harsh',

    source: 'https://et.wikipedia.org/wiki/Sinikael-part',
  },
  frog: {
    does: 'krooksub',
    says: 'Nii meelitavad isased konnad kevadel emaseid enda juurde.',
    like: 'harsh',
    months: [4, 5],
    source: 'http://vana.loodusajakiri.ee/eesti_loodus/EL/vanaweb/0104/marko.html',
  },
  tit: {
    does: 'laulab',
    says: 'Tii-ta, tii-ta! Ta hakkab laulma juba enne päikesetõusu.',
    like: 'song',
    months: [1, 6],
    source: 'https://www.eoy.ee/rasvatihane/tihased/rasvatihane.html',
  },
  raven: {
    does: 'kronksub',
    says: 'Mängides oskab ta ka kõlavalt klonksuda.',
    like: 'harsh',

    source: 'https://www.looduskalender.ee/n/node/4497',
  },
  jay: {
    does: 'krääksub',
    says: 'Nii hoiatab ta teisi ohu eest.',
    like: 'harsh',

    source: 'https://www.looduskalender.ee/vana/node/10058.html',
  },
  crane: {
    does: 'kruugutab',
    says: 'Hommikuti hüüavad isa- ja emakurg koos: see koht on meie!',
    like: 'howl',

    source: 'https://novaator.err.ee/1085734/sookurgede-laulu-saladus-peitub-sunkroonsuses',
  },
  cuckoo: {
    does: 'kukub',
    says: 'Kukub ainult isalind. Nii kutsub ta emast.',
    like: 'song',
    months: [5, 7],
    source: 'https://bio.edu.ee/loomad/Linnud/CUCCAN2.htm',
  },
  crossbill: {
    does: 'hüüab',
    says: 'Kip-kip! Nii teeb ta lennates.',
    like: 'song',

    source: 'https://et.wikipedia.org/wiki/Kuuse-käbilind',
  },
  bullfinch: {
    does: 'vilistab',
    says: 'Ta vile on nukker: püü, püü.',
    like: 'song',

    source: 'https://www.looduskalender.ee/n/node/5380',
  },
};

const URLS = import.meta.glob<string>('./voices/*.m4a', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
export const voiceUrl = (id: string): string => URLS[`./voices/${id}.m4a`] ?? '';
/** How long it calls, in milliseconds. */
export const voiceMs = (id: string): number => (lengths as Record<string, number>)[id]! * 1000;

export const hasVoice = (id: string): boolean => id in CALLS;
export const callsIn = (id: string, month: number): boolean => {
  const months = CALLS[id]?.months;
  return hasVoice(id) && (!months || (month >= months[0] && month <= months[1]));
};
