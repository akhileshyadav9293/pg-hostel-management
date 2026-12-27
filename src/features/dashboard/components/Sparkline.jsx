const WIDTH = 72;
const HEIGHT = 28;

const toneClasses = {
  positive: 'text-emerald-500',
  negative: 'text-red-500',
  neutral: 'text-primary',
};

export function Sparkline({ values, tone = 'neutral' }) {
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * WIDTH;
      const y = span === 0 ? HEIGHT / 2 : HEIGHT - 2 - ((value - min) / span) * (HEIGHT - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      aria-label="Six month trend"
      className={`h-7 w-18 shrink-0 overflow-visible ${toneClasses[tone]}`}
      role="img"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      <polyline
        fill="none"
        points={points}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
      />
    </svg>
  );
}
