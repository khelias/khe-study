/** What Oma mets says, from the pack's words. */
import { ANIMAL_ITEMS, THING_ITEMS } from '../../curriculum/packs/nature/forest';
import {
  isAnimal,
  isCold,
  tellingAt,
  type ForestAnimal,
  type ForestOption,
  type ForestTask,
} from '../../engine/ownForest';
import type { LocaleCode } from '../../curriculum/types';
import type { Translations } from '../../i18n';

type Text = Translations['games']['own_forest'];

/** A sentence, with its first letter large. */
export const sentence = (text: string): string =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

export const animalName = (animal: ForestAnimal, locale: LocaleCode): string =>
  ANIMAL_ITEMS[animal].name[locale];

/** What a card is called; as food a thing goes by what there is to eat of it. */
export function optionName(
  option: ForestOption,
  kind: ForestTask['kind'],
  locale: LocaleCode,
): string {
  if (isAnimal(option)) return animalName(option, locale);
  const { name, food } = THING_ITEMS[option];
  return (kind === 'food' ? food : name)[locale];
}

/** Where it lives, or what it eats in this month. */
export function tells(
  animal: ForestAnimal,
  about: 'home' | 'food',
  month: number,
  locale: LocaleCode,
): string {
  const { home, cold, warm } = ANIMAL_ITEMS[animal].says;
  if (about === 'home') return home[locale];
  return ((isCold(month) && cold) || warm)[locale];
}

interface Asked {
  task: ForestTask;
  level: number;
  month: number;
  /** A wrong one was picked, so what is true is told. */
  missed: boolean;
}

/** What is asked, and a smaller line under it. */
export function ask(
  { task, level, month, missed }: Asked,
  text: Text,
  locale: LocaleCode,
): [string, string?] {
  const { animal } = task;
  const who = animalName(animal, locale);
  switch (task.kind) {
    case 'sign': {
      const { riddle, signName } = ANIMAL_ITEMS[animal];
      if (task.clue === 'riddle') return [riddle[locale], text.whoAmI];
      return task.clue === 'track' ? [text.whoseTrack] : [text.whoseSign, signName?.[locale]];
    }
    case 'home':
    case 'food': {
      const question = (task.kind === 'home' ? text.whereLives : text.whatEats).replace(
        '{who}',
        who,
      );
      const reads = tellingAt(level) === 'words' || missed;
      return reads ? [question, tells(animal, task.kind, month, locale)] : [question];
    }
    case 'awake':
      return [text.whoIsUp];
    case 'winter':
      return [text.whoSleeps];
  }
}

/** What turned out to be true. */
export function told(task: ForestTask, month: number, text: Text, locale: LocaleCode): string {
  const who = animalName(task.animal, locale);
  if (task.kind === 'home' || task.kind === 'food')
    return tells(task.animal, task.kind, month, locale);
  const say = { sign: text.itWas, awake: text.isUp, winter: text.sleeps }[task.kind];
  return say.replace('{who}', who);
}
