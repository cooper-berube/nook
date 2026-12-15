interface GoalRingProps {
  minutes: number;
  goal: number;
}

const R = 26;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Ring that fills as today's minutes approach the daily goal. */
export function GoalRing({ minutes, goal }: GoalRingProps) {
  const fraction = goal > 0 ? Math.min(1, minutes / goal) : 0;
  return (
    <svg
      className="goal-ring"
      viewBox="0 0 64 64"
      width="64"
      height="64"
      role="img"
      aria-label={`${Math.floor(minutes)} of ${goal} minutes today`}
    >
      <circle cx="32" cy="32" r={R} className="ring-track" />
      <circle
        cx="32"
        cy="32"
        r={R}
        className="ring-fill"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="36" textAnchor="middle">
        {Math.floor(minutes)}/{goal}
      </text>
    </svg>
  );
}
