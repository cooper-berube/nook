import { ShelfIcon, StatsIcon, TimerIcon } from './icons';

/** The three main screens. */
export type Tab = 'shelf' | 'read' | 'stats';

const TABS = [
  { id: 'shelf', label: 'Shelf', Icon: ShelfIcon },
  { id: 'read', label: 'Read', Icon: TimerIcon },
  { id: 'stats', label: 'Stats', Icon: StatsIcon },
] as const;

interface BottomNavProps {
  tab: Tab;
  onChange: (tab: Tab) => void;
  timerRunning: boolean;
}

/** Tab bar along the bottom of the screen. */
export function BottomNav({ tab, onChange, timerRunning }: BottomNavProps) {
  return (
    <nav className="bottom-nav">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={tab === id ? 'active' : ''}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <span className="nav-icon">
            <Icon />
            {id === 'read' && timerRunning && (
              <span className="nav-dot" aria-label="timer running" />
            )}
          </span>
          {label}
        </button>
      ))}
    </nav>
  );
}
