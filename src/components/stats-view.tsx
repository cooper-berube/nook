import { useMemo, useState } from 'react';
import { formatMinutes } from '../lib/format';
import {
  buildBuckets,
  lastWeekDots,
  minutesToday,
  readingStreak,
  summarize,
} from '../lib/stats';
import type { Metric, Period } from '../lib/stats';
import { useNow } from '../state/hooks';
import { useLibrary } from '../state/library-context';
import { BarChart } from './bar-chart';
import { GoalRing } from './goal-ring';
import { FlameIcon, GearIcon } from './icons';
import { SettingsSheet } from './settings-sheet';

const PERIODS: { id: Period; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];

/** Charts, totals, streak and daily goal. */
export function StatsView() {
  const { sessions, settings } = useLibrary();
  const now = useNow(60_000);
  const [period, setPeriod] = useState<Period>('week');
  const [metric, setMetric] = useState<Metric>('pages');
  const [selected, setSelected] = useState<number | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const buckets = useMemo(
    () => buildBuckets(sessions, period, now),
    [sessions, period, now],
  );
  const summary = summarize(buckets);
  const index = selected ?? buckets.length - 1;
  const bar = buckets[index];
  const streak = readingStreak(sessions, now);
  const today = minutesToday(sessions, now);
  const goal = settings.dailyGoalMinutes;
  const left = Math.ceil(goal - today);

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">Your habits</span>
          <h1>Stats</h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Settings and backup"
          onClick={() => setShowSettings(true)}
        >
          <GearIcon />
        </button>
      </header>

      <div className="segmented period-switch" role="tablist">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={period === p.id}
            onClick={() => {
              setPeriod(p.id);
              setSelected(null);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <section className="card chart-card">
        <div className="chart-head">
          <div>
            <span className="eyebrow">{bar.title}</span>
            <div className="chart-value">
              {metric === 'pages'
                ? Math.round(bar.pages)
                : formatMinutes(bar.minutes)}
              {metric === 'pages' && <small> pages</small>}
            </div>
          </div>
          <div className="toggle" role="group" aria-label="Measure">
            {(['pages', 'minutes'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
              >
                {m === 'pages' ? 'Pages' : 'Minutes'}
              </button>
            ))}
          </div>
        </div>
        <BarChart
          buckets={buckets}
          metric={metric}
          selected={index}
          onSelect={setSelected}
        />
      </section>

      <div className="tiles">
        <div className="tile">
          <span className="label">Pages</span>
          <strong>{summary.pages}</strong>
        </div>
        <div className="tile">
          <span className="label">Time read</span>
          <strong>{formatMinutes(summary.minutes)}</strong>
        </div>
        <div className="tile">
          <span className="label">Pace</span>
          <strong>
            {summary.pace ?? '–'}
            <small> pg/hr</small>
          </strong>
        </div>
      </div>

      <section className="card streak-card">
        <GoalRing minutes={today} goal={goal} />
        <div>
          <strong className="streak-title">
            <FlameIcon className="flame" width="16" height="16" />
            {streak}-day streak
          </strong>
          <p className="muted small">
            {left > 0
              ? `${left} more minute${left === 1 ? '' : 's'} today to reach your goal`
              : 'Daily goal reached — lovely.'}
          </p>
          <div className="day-dots">
            {lastWeekDots(sessions, now).map((d, i) => (
              <span
                key={i}
                className={`day-dot${d.read ? ' read' : ''}${
                  d.isToday ? ' today' : ''
                }`}
              >
                {d.letter}
              </span>
            ))}
          </div>
        </div>
      </section>

      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </main>
  );
}
