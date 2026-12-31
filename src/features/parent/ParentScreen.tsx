/** The parent's page: learners, today's focus, how it goes, and the settings a child does not need. */
import React, { useState } from 'react';
import { Check, ChevronRight, Pencil, Plus, X } from 'lucide-react';
import { InlinePrompt, Page, Switch } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useUnlockedAchievementCopies } from '../../hooks/useUnlockedAchievementCopies';
import { getLocale, setLocale, type SupportedLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { StageDialog } from '../menu/StageDialog';
import { focusTopic } from '../menu/focusTopic';
import { ParentModal } from '../modals/ParentModal';
import { StatsModal } from '../modals/StatsModal';
import { TutorialModal } from '../modals/TutorialModal';
import { givenName, learnerName } from '../menu/gameTitle';
import { InstallRow } from './InstallRow';
import { OpenRow, rowClass } from './OpenRow';
import { PasteProgress } from './PasteProgress';
import { MOVED, TOPIC_LIST } from '../../site';

const LANGUAGES: { locale: SupportedLocale; name: string }[] = [
  { locale: 'et', name: 'Eesti' },
  { locale: 'en', name: 'English' },
];

const iconClass = 'flex h-14 w-14 shrink-0 items-center justify-center text-muted';

type Dialog =
  | { kind: 'stage' | 'focus' | 'stats' | 'tutorial' | 'add' | 'reset' | 'share' }
  | { kind: 'rename' | 'remove'; id: string; name: string };

export const ParentScreen: React.FC = () => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const locale = getLocale();
  const learners = useGameStore((state) => state.learners);
  const activeId = useGameStore((state) => state.activeLearnerId);
  const activeName = useGameStore((state) => state.activeLearnerProfile.displayName);
  const stage = useGameStore((state) => state.activeLearnerProfile.schoolStage);
  const { focus, stats } = useGameStore((state) => state.activeLearnerProfile.meta);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const demoStarsEnabled = useGameStore((state) => state.demoStarsEnabled);
  const sharesPlay = useGameStore((state) => state.sharesPlay);
  const { enriched } = useUnlockedAchievementCopies();
  const store = useGameStore.getState;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const opener = (
    label: string,
    kind: 'stage' | 'focus' | 'stats' | 'tutorial',
    value?: string,
  ) => <OpenRow label={label} value={value} onClick={() => setDialog({ kind })} />;

  return (
    <Page title={formatText(t.parent.entry)} links>
      <section aria-labelledby="parent-learners" className="mb-6">
        <h2 id="parent-learners" className="ui-heading mb-2.5">
          {formatText(t.parent.who)}
        </h2>
        <ul className="ui-card overflow-hidden">
          {learners.map((learner) => (
            <li key={learner.id} className="ui-row flex items-center">
              <button
                type="button"
                aria-pressed={learner.id === activeId}
                onClick={() => store().setActiveLearner(learner.id)}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 text-left text-[17px]"
              >
                <span className={`truncate ${learner.id === activeId ? 'font-bold' : ''}`}>
                  {learnerName(t, learner.displayName)}
                </span>
                {learner.id === activeId && (
                  <Check size={22} strokeWidth={3} aria-hidden className="shrink-0 text-study" />
                )}
              </button>
              <button
                type="button"
                aria-label={formatText(
                  `${t.menuSpecific.renameLearner}: ${learnerName(t, learner.displayName)}`,
                )}
                onClick={() =>
                  setDialog({
                    kind: 'rename',
                    id: learner.id,
                    name: givenName(learner.displayName),
                  })
                }
                className={iconClass}
              >
                <Pencil size={20} aria-hidden />
              </button>
              {learners.length > 1 && (
                <button
                  type="button"
                  aria-label={formatText(
                    `${t.menuSpecific.removeLearner}: ${learnerName(t, learner.displayName)}`,
                  )}
                  onClick={() =>
                    setDialog({
                      kind: 'remove',
                      id: learner.id,
                      name: learnerName(t, learner.displayName),
                    })
                  }
                  className={iconClass}
                >
                  <X size={20} aria-hidden />
                </button>
              )}
            </li>
          ))}
          <li className="ui-row">
            <button
              type="button"
              onClick={() => setDialog({ kind: 'add' })}
              className={`${rowClass} font-bold`}
            >
              <Plus size={22} strokeWidth={3} aria-hidden className="text-study" />
              {formatText(t.menuSpecific.addLearner)}
            </button>
          </li>
        </ul>
      </section>

      <section aria-labelledby="parent-practice" className="mb-6">
        <h2 id="parent-practice" className="ui-heading mb-2.5 truncate">
          {formatText(givenName(activeName) || t.parent.practice)}
        </h2>
        <div className="ui-card overflow-hidden">
          {opener(t.home.school, 'stage', stage === undefined ? undefined : t.home.stages[stage])}
          {opener(t.parent.focus, 'focus', focus ? focusTopic(t, focus) : t.parent.auto)}
          {opener(t.menu.stats, 'stats')}
        </div>
      </section>

      <section aria-labelledby="parent-app">
        <h2 id="parent-app" className="ui-heading mb-2.5">
          {formatText(t.menu.title)}
        </h2>
        <div className="ui-card overflow-hidden">
          {MOVED && <InstallRow />}
          <Switch
            label={formatText(t.menu.sound)}
            checked={soundEnabled}
            onToggle={() => store().toggleSound()}
            className={`${rowClass} font-bold`}
          />
          {MOVED && (
            <Switch
              label={formatText(t.parent.share)}
              checked={sharesPlay}
              // Off at once; on only once a parent has read what is told.
              onToggle={() =>
                sharesPlay ? store().setSharesPlay(false) : setDialog({ kind: 'share' })
              }
              className={`${rowClass} font-bold`}
            />
          )}
          <div className={rowClass} role="group" aria-label={formatText(t.menuSpecific.language)}>
            <span className="flex-1 font-bold">{formatText(t.menuSpecific.language)}</span>
            {LANGUAGES.map(({ locale: code, name }) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={code === locale}
                onClick={() => setLocale(code)}
                className={`min-h-11 rounded-full px-4 font-bold ${code === locale ? 'bg-study text-white' : 'bg-sunken'}`}
              >
                {name}
              </button>
            ))}
          </div>
          {opener(t.parent.howItWorks, 'tutorial')}
          {MOVED && locale === 'et' && (
            <a href={`/${TOPIC_LIST}/`} className={`${rowClass} font-bold`}>
              <span className="min-w-0 flex-1">{t.parent.byTopic}</span>
              <ChevronRight size={22} aria-hidden className="shrink-0 text-muted" />
            </a>
          )}
          {MOVED && <PasteProgress className={`${rowClass} font-bold`} />}
          <Switch
            label={formatText(t.menuSpecific.demoStars)}
            checked={demoStarsEnabled}
            onToggle={() => store().setDemoStarsEnabled(!demoStarsEnabled)}
            className={`${rowClass} font-bold`}
          />
          <button
            type="button"
            onClick={() => setDialog({ kind: 'reset' })}
            className={`${rowClass} font-bold text-bad`}
          >
            {formatText(t.menuSpecific.deleteProgress)}
          </button>
        </div>
      </section>

      {dialog?.kind === 'stage' && <StageDialog onClose={close} />}
      {dialog?.kind === 'focus' && <ParentModal onClose={close} />}
      {dialog?.kind === 'stats' && (
        <StatsModal stats={stats} unlockedAchievements={enriched} onClose={close} />
      )}
      {dialog?.kind === 'tutorial' && (
        <TutorialModal
          onClose={() => {
            store().markTutorialSeen();
            close();
          }}
        />
      )}
      {dialog?.kind === 'share' && (
        <InlinePrompt
          variant="confirm"
          title={formatText(t.parent.share)}
          message={formatText(t.parent.shareBody)}
          confirmLabel={formatText(t.parent.shareAllow)}
          cancelLabel={formatText(t.common.cancel)}
          stacked
          onConfirm={() => {
            store().setSharesPlay(true);
            close();
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'add' && (
        <InlinePrompt
          variant="input"
          title={formatText(t.menuSpecific.addLearnerTitle)}
          message={formatText(t.menuSpecific.addLearnerNamePrompt)}
          placeholder={formatText(t.menuSpecific.addLearnerNamePlaceholder)}
          confirmLabel={formatText(t.common.save)}
          cancelLabel={formatText(t.common.cancel)}
          onConfirm={(name) => {
            store().setActiveLearner(store().addLearner({ displayName: name }));
            close();
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'rename' && (
        <InlinePrompt
          variant="input"
          title={formatText(t.menuSpecific.renameLearner)}
          message={formatText(t.menuSpecific.addLearnerNamePrompt)}
          placeholder={formatText(t.menuSpecific.addLearnerNamePlaceholder)}
          initialValue={dialog.name}
          confirmLabel={formatText(t.common.save)}
          cancelLabel={formatText(t.common.cancel)}
          onConfirm={(name) => {
            store().renameLearner(dialog.id, name);
            close();
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'remove' && (
        <InlinePrompt
          variant="confirm"
          title={formatText(t.menuSpecific.removeLearnerTitle)}
          message={formatText(t.menuSpecific.removeLearnerConfirm).replace('{name}', dialog.name)}
          confirmLabel={formatText(t.common.delete)}
          cancelLabel={formatText(t.common.cancel)}
          destructive
          onConfirm={() => {
            store().removeLearner(dialog.id);
            close();
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'reset' && (
        <InlinePrompt
          variant="confirm"
          title={formatText(t.menuSpecific.deleteProgressTitle)}
          message={formatText(t.menuSpecific.deleteProgressConfirm)}
          confirmLabel={formatText(t.common.delete)}
          cancelLabel={formatText(t.common.cancel)}
          destructive
          onConfirm={() => {
            store().resetGame();
            close();
          }}
          onCancel={close}
        />
      )}
    </Page>
  );
};
