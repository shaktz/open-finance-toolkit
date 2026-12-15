import { useEffect, useRef, useState } from 'react';
import { useRegion } from '../../app/region';

interface StackedBarsProps {
  title: string;
  /** Names of the lower and upper parts of each bar. */
  series: readonly [string, string];
  bars: readonly { label: string; values: readonly [number, number] }[];
}

const HEIGHT = 200;
const GAP = 2;

/** Decorative for screen readers: the page always gives the same data in a table. */
export function StackedBars({ title, series, bars }: StackedBarsProps) {
  const { money } = useRegion();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const highest = Math.max(...bars.map(({ values }) => values[0] + values[1]), 1);
  const step = width / bars.length;
  const barWidth = Math.max(1, Math.min(28, step - GAP));
  const shown = bars[active ?? bars.length - 1];

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-semibold">{title}</h2>
      {shown && (
        <p aria-hidden="true" className="mt-1 flex flex-wrap gap-x-5 text-sm tabular-nums">
          <span className="font-semibold">{shown.label}</span>
          {series.map((name, index) => (
            <span key={name} className="flex items-center gap-2">
              <span
                className={`size-3 rounded-sm ${index === 0 ? 'bg-series-a' : 'bg-series-b'}`}
              />
              {name} {money(shown.values[index as 0 | 1], 0)}
            </span>
          ))}
        </p>
      )}
      <div ref={container} aria-hidden="true" onPointerLeave={() => setActive(null)}>
        <svg width={width} height={HEIGHT} className="mt-3 block">
          {bars.map(({ label, values }, index) => {
            const x = step * index + (step - barWidth) / 2;
            const lower = (values[0] / highest) * HEIGHT;
            const upper = (values[1] / highest) * HEIGHT;
            const space = lower > GAP && upper > GAP ? GAP : 0;
            return (
              <g
                key={label}
                opacity={active === null || active === index ? 1 : 0.45}
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
              >
                <rect x={step * index} width={step} height={HEIGHT} fill="transparent" />
                <rect
                  x={x}
                  y={HEIGHT - lower}
                  width={barWidth}
                  height={lower}
                  className="fill-series-a"
                />
                <rect
                  x={x}
                  y={HEIGHT - lower - upper}
                  width={barWidth}
                  height={Math.max(0, upper - space)}
                  rx={Math.min(3, barWidth / 4)}
                  className="fill-series-b"
                />
              </g>
            );
          })}
          <line x2={width} y1={HEIGHT - 0.5} y2={HEIGHT - 0.5} className="stroke-field" />
        </svg>
        <div className="mt-1 flex justify-between text-sm text-muted">
          <span>{bars[0]?.label}</span>
          {bars.length > 1 && <span>{bars.at(-1)?.label}</span>}
        </div>
      </div>
    </div>
  );
}
