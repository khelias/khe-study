import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import type { SnakeSessionStats } from '../../stores/playSessionStore';

interface SnakeSessionSummaryProps {
  stats: SnakeSessionStats;
}

/** What a snake round practised, with the three facts missed most. */
export const SnakeSessionSummary: React.FC<SnakeSessionSummaryProps> = ({ stats }) => {
  const t = useTranslation();
  const summary = t.game.snakeSummary;

  const accuracyPct =
    stats.factsAttempted > 0 ? Math.round((stats.factsCorrect / stats.factsAttempted) * 100) : 0;

  const hardestFacts = Object.entries(stats.factHistory)
    .map(([equation, h]) => ({
      equation,
      attempts: h.attempts,
      wrong: h.attempts - h.correct,
    }))
    .filter((f) => f.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.attempts - a.attempts)
    .slice(0, 3);

  return (
    <div className="ui-card px-4 py-3">
      <div className="ui-label mb-2 text-center">{summary.title}</div>

      <div className="mb-2 grid grid-cols-2 gap-x-4 gap-y-2">
        <SummaryStat label={summary.maxLength} value={`${stats.maxSnakeLength}`} />
        <SummaryStat
          label={summary.accuracy}
          value={stats.factsAttempted > 0 ? `${accuracyPct}%` : '-'}
        />
        <SummaryStat label={summary.bestStreak} value={`${stats.maxStreak}`} />
        <SummaryStat label={summary.factsAttempted} value={`${stats.factsAttempted}`} />
      </div>

      {stats.factsAttempted === 0 ? (
        <p className="text-sm text-muted">{summary.noFactsAttempted}</p>
      ) : hardestFacts.length === 0 ? (
        <p className="text-sm text-ok font-semibold">{summary.noMistakes}</p>
      ) : (
        <div>
          <div className="ui-label mb-1">{summary.hardestFacts}</div>
          <ul className="flex flex-wrap gap-2">
            {hardestFacts.map((f) => (
              <li
                key={f.equation}
                className="rounded-full bg-bad/10 px-3 py-1 font-bold tabular-nums text-bad"
              >
                {f.equation}
                <span className="ml-1.5 font-sans text-xs">
                  ✕{f.wrong}/{f.attempts}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const SummaryStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="text-center">
    <div className="ui-label mb-0.5">{label}</div>
    <div className="text-xl font-bold tabular-nums">{value}</div>
  </div>
);
