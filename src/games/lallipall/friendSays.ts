import type { Flyer } from '../../engine/lallipall';
import type { useTranslation } from '../../i18n/useTranslation';
import type { Throw } from './stage/sim';

type Text = ReturnType<typeof useTranslation>['games']['lallipall']['friends'];

/** What is said of a friend who is to be thrown or is in the air; undefined when it is no matter of theirs. */
export function friendSays(
  phase: string,
  who: Flyer,
  throws: readonly Throw[],
  text: Text,
): string | undefined {
  if (phase === 'point') return text.point;
  if (who === 'lalli') return undefined;
  if (phase === 'aim') return text.does[who];
  if (phase !== 'fly') return undefined;
  const { taps = [], steers = [] } = throws[throws.length - 1] ?? {};
  return taps.length + steers.length > 0 ? '' : text.touch[who];
}
