import { behind, onRails, RAILS, wayOf, type TrainLayout } from './layout';
import { carBox, type CarName } from './pictures';

/** The drawings' columns, as COLUMNS in `art/pack.py`. */
export const COLUMNS = 8;
/** From the rails to the middle of each drawing, in units. */
const LIFT: Record<CarName, number> = { engine: 21, wagon: 10.6 };
/** The drawing's middle is this far right of the rails' point. */
export const ASIDE = 4.6;
/** Puts the train on the screen at a share of its lap; every piece finds its own by `data-car`. */
export function paintTrain(train: HTMLElement, layout: TrainLayout, share: number): void {
  const { size, loop } = layout;
  const { park, round } = RAILS[loop];
  const place = park + share * round;
  for (const car of train.children) {
    if (!(car instanceof HTMLElement) || !car.dataset.car) continue;
    const i = Number(car.dataset.car);
    const { x, y, turn } = onRails(layout, i < 0 ? place : behind(layout, place, i));
    const name = i < 0 ? 'engine' : 'wagon';
    const ways = carBox(name)[4] ?? 1;
    const way = wayOf(turn, ways);
    const right = String(Math.cos(turn) > 0);
    car.style.transform = `translate(${x + ASIDE * size}px, ${y - LIFT[name] * size}px)`;
    car.style.zIndex = String(100 + Math.round(y));
    if (car.dataset.right !== right) car.dataset.right = right;
    if (car.dataset.way === String(way)) continue;
    car.dataset.way = String(way);
    const drawn = car.firstElementChild;
    if (!(drawn instanceof HTMLElement)) continue;
    const rows = Math.ceil(ways / COLUMNS);
    drawn.style.backgroundPosition = `${((way % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(way / COLUMNS) / (rows - 1)) * 100}%`;
  }
}
