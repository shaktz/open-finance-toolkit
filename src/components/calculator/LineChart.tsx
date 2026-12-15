import { useEffect, useRef, useState } from 'react';

interface LineChartProps {
  title: string;
  labels: readonly string[];
  series: readonly { name: string; values: readonly number[] }[];
  format: (value: number) => string;
  /** Which point to describe before anyone points at the chart. */
  initial?: number;
}

const HEIGHT = 220;
const PAD = 6;
const strokes = ['stroke-series-a', 'stroke-series-b', 'stroke-series-c'];
const dots = ['bg-series-a', 'bg-series-b', 'bg-series-c'];
const fills = ['fill-series-a', 'fill-series-b', 'fill-series-c'];

/** Decorative for screen readers: the page always gives the same data in text or a table. */
export function LineChart({ title, labels, series, format, initial }: LineChartProps) {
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

  const all = series.flatMap(({ values }) => values);
  const lowest = Math.min(0, ...all);
  const highest = Math.max(0, ...all);
  const range = highest - lowest || 1;
  const last = labels.length - 1;
  const x = (index: number) => PAD + (index / Math.max(1, last)) * Math.max(0, width - 2 * PAD);
  const y = (value: number) => PAD + ((highest - value) / range) * (HEIGHT - 2 * PAD);
  const shown = active ?? initial ?? last;

  const follow = (clientX: number) => {
    const box = container.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    const position = (clientX - box.left - PAD) / (box.width - 2 * PAD);
    setActive(Math.max(0, Math.min(last, Math.round(position * last))));
  };

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p aria-hidden="true" className="mt-1 flex flex-wrap gap-x-5 text-sm tabular-nums">
        <span className="font-semibold">{labels[shown]}</span>
        {series.map(({ name, values }, index) => (
          <span key={name} className="flex items-center gap-2">
            <span className={`h-1 w-4 rounded-sm ${dots[index]}`} />
            {name} {format(values[shown] ?? 0)}
          </span>
        ))}
      </p>
      <div
        ref={container}
        aria-hidden="true"
        onPointerMove={(event) => follow(event.clientX)}
        onPointerDown={(event) => follow(event.clientX)}
        onPointerLeave={() => setActive(null)}
      >
        <svg width={width} height={HEIGHT} className="mt-3 block">
          <line x2={width} y1={y(0)} y2={y(0)} className="stroke-field" />
          <line x1={x(shown)} x2={x(shown)} y2={HEIGHT} className="stroke-line" />
          {series.map(({ name, values }, index) => (
            <g key={name}>
              <polyline
                points={values.map((value, i) => `${x(i)},${y(value)}`).join(' ')}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                className={strokes[index]}
              />
              <circle
                cx={x(shown)}
                cy={y(values[shown] ?? 0)}
                r={4}
                className={`${fills[index]} stroke-paper`}
                strokeWidth={2}
              />
            </g>
          ))}
        </svg>
        <div className="mt-1 flex justify-between text-sm text-muted">
          <span>{labels[0]}</span>
          <span>{labels[last]}</span>
        </div>
      </div>
    </div>
  );
}
