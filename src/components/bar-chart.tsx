import type { Bucket, Metric } from '../lib/stats';

interface BarChartProps {
  buckets: Bucket[];
  metric: Metric;
  selected: number;
  onSelect: (index: number) => void;
}

const HEIGHT = 140;

/** Bars for each day, month or year; tap one to see its value. */
export function BarChart({
  buckets,
  metric,
  selected,
  onSelect,
}: BarChartProps) {
  const values = buckets.map((b) => b[metric]);
  const max = Math.max(1, ...values);
  return (
    <div className="bar-chart" style={{ height: HEIGHT + 22 }}>
      <div className="bars" style={{ height: HEIGHT }}>
        {buckets.map((b, i) => (
          <button
            key={b.start}
            type="button"
            className={`bar-hit${i === selected ? ' selected' : ''}`}
            aria-label={`${b.title}: ${Math.round(values[i])} ${metric}`}
            aria-pressed={i === selected}
            onClick={() => onSelect(i)}
          >
            <span
              className="bar"
              style={{
                height:
                  values[i] > 0 ? Math.max(3, (values[i] / max) * HEIGHT) : 0,
              }}
            />
          </button>
        ))}
      </div>
      <div className="bar-labels">
        {buckets.map((b) => (
          <span key={b.start}>{b.showLabel ? b.label : ''}</span>
        ))}
      </div>
    </div>
  );
}
