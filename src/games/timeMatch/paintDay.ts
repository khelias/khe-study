import { handAngle, lightAt, skyAt, type DayLayout } from './layout';

/**
 * Shows a time past React: the hands, how dark the wood is, and where the sun and the moon stand. The
 * `day-` classes in `index.css` read these properties, so a frame costs no render.
 */
export function paintDay(stage: HTMLElement, layout: DayLayout, minutes: number): void {
  const { night, stars, dusk, lamps, sun, moon } = lightAt(minutes);
  const set = (name: string, value: string | number) => stage.style.setProperty(name, `${value}`);
  set('--hour', `${handAngle(minutes, 'hour')}deg`);
  set('--minute', `${handAngle(minutes, 'minute')}deg`);
  set('--night', night);
  set('--stars', stars);
  set('--dusk', dusk);
  set('--lamps', lamps);
  for (const [name, share] of Object.entries({ sun, moon })) {
    const { x, y } = skyAt(layout, share ?? 0);
    set(`--${name}-on`, share === null ? 0 : 1);
    set(`--${name}-at`, `translate(${x}px, ${y}px)`);
  }
}
