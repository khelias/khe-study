/**
 * The tracks of Lallipall's friends: each of the first brings one and shows what only that one can do,
 * and on the others the child finds out whom to throw.
 */
import { bringerOf, CHOOSING, type Flyer } from '../../engine/lallipall';
import {
  beast,
  bouncer,
  HIGH,
  PAIR,
  PYRAMID,
  SHOWN,
  stand,
  TRACKS,
  TWO,
  wall,
  whole,
  type Track,
} from './tracks';

const ONE = [1];
const pole = (x: number, z: number, top: number) => stand(x, z, 0.62, top, ONE);

export const FRIEND_TRACKS: readonly Track[] = [
  {
    ...whole('beach', bringerOf('nunnu'), {
      // The topmost crate looks over the wall, so that one sees what is behind it.
      stands: [stand(11.8, 0, 1.4, 1.9, PYRAMID)],
      walls: [wall(8, 0, 4.4, 4.6)],
    }),
    brings: 'nunnu',
  },
  {
    ...whole('ice', bringerOf('ossu'), {
      stands: [
        stand(11, -3.6, 1.12, 0, PAIR),
        stand(11, 0, 1.12, 0, PAIR),
        stand(11, 3.6, 1.12, 0, PAIR),
      ],
    }),
    brings: 'ossu',
  },
  {
    ...whole('bog', bringerOf('liisu'), {
      stands: [
        pole(8.5, 0, 1.6),
        pole(11.2, 1.7, 1.5),
        pole(14, 2, 1.4),
        pole(16.8, 0, 1.3),
        pole(19.4, -2, 1.2),
      ],
    }),
    brings: 'liisu',
  },
  {
    // The crates of the first stand are what the others are knocked down with.
    ...whole('bog', bringerOf('krastu'), {
      stands: [
        stand(8, 0, 1.12, -0.1, PAIR),
        pole(14.4, -3.6, 1),
        pole(14.8, 0, 1.4),
        pole(14.4, 3.6, 1),
      ],
    }),
    brings: 'krastu',
  },
  {
    ...whole('beach', bringerOf('muki'), {
      stands: [stand(11.5, 0, 0.5, 5.4, [1, 1, 1])],
    }),
    brings: 'muki',
  },
  {
    ...whole('ice', CHOOSING[0]!, {
      stands: [stand(15.2, 0, 1.4, 1.8, PYRAMID)],
      walls: [wall(6.6, 0, 3.6, 4.4), wall(9.2, 0, 3.6, 4.4), wall(11.8, 0, 3.6, 4.4)],
    }),
    best: 'nunnu',
  },
  {
    ...whole('beach', CHOOSING[1]!, {
      stands: [stand(11, -3.2, 1.12, 1.6, PAIR), stand(11, 3.2, 1.12, 1.6, PAIR)],
      walls: [wall(7.4, -3.2, 2.2, 3), wall(7.4, 3.2, 2.2, 3)],
    }),
    best: 'nunnu',
  },
  {
    ...whole('bog', CHOOSING[2]!, {
      stands: [stand(8, -1.2, 1.12, -0.1, PAIR), stand(13.4, 1.6, 1.12, HIGH, PAIR)],
    }),
    best: 'muki',
  },
  {
    ...whole('ice', CHOOSING[3]!, {
      stands: [stand(13.5, -3.7, 1, 0, TWO), stand(13, 0, 1, 0, TWO), stand(13.5, 3.7, 1, 0, TWO)],
    }),
    best: 'ossu',
  },
  {
    ...whole('beach', CHOOSING[4]!, {
      gold: 2,
      stands: [pole(9, 2.6, 1.6), pole(12.4, 0, 1.5), pole(15.6, -2.8, 1.4), pole(19, 0, 1.2)],
      walls: [wall(10.8, -3, 2.2, 5), wall(14, 3, 2.2, 5)],
    }),
    best: 'liisu',
  },
  {
    ...whole('bog', CHOOSING[5]!, {
      throws: 5,
      gold: 2,
      stands: [
        stand(11, -4.4, 1.12, -0.1, PAIR),
        stand(12.6, 0, 1.12, HIGH, PAIR),
        stand(10.4, 4.2, 0.85, -0.1, TWO),
      ],
      walls: [wall(8, -4.4, 2, 4)],
      beasts: [beast('frog', 6.4, 1.8)],
      bouncers: [bouncer(6, 5.4, 1)],
    }),
    best: 'muki',
  },
];

const BY_ID = new Map([...TRACKS, ...FRIEND_TRACKS].map((track) => [track.id, track]));
export const trackOf = (id: string): Track => {
  const track = BY_ID.get(id);
  if (!track) throw new Error(`No track ${id}`);
  return track;
};

/** Every track there is a golden crate for, in the order of the page of tracks. */
export const PLAYABLE: readonly Track[] = [...SHOWN, ...FRIEND_TRACKS];

/** Who flies on a track: the friend it brings, or whom the child has picked. */
export const flyerOn = ({ brings }: Track, picked: Flyer): Flyer => brings ?? picked;
/** Whether the child chooses whom to throw: some friend has come, and the track does not bring one. */
export const hasChoice = ({ brings }: Track, flyers: readonly Flyer[]): boolean =>
  !brings && flyers.length > 1;
/** Whom to point at after a throw that took nothing down, where there is a clever choice. */
export const hintOn = ({ best }: Track, who: Flyer, wasted: boolean): Flyer | null =>
  wasted && best && best !== who ? best : null;
