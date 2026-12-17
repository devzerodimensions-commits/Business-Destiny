import { rashis, grahas } from '@/lib/vedic-astrology.mjs';
export type ChartHouse = { bhava: number; rashi: number; grahas: string[] };
const anchors = [
  [0.5, 0.26],
  [0.25, 0.12],
  [0.11, 0.26],
  [0.26, 0.5],
  [0.11, 0.74],
  [0.25, 0.88],
  [0.5, 0.74],
  [0.75, 0.88],
  [0.89, 0.74],
  [0.74, 0.5],
  [0.89, 0.26],
  [0.75, 0.12],
];
const name = (g: string) => grahas[g as keyof typeof grahas];
/** North Indian chart. Houses are fixed; the number in each box is the sign. */
export function BirthChart({
  bhavas,
  selected,
  onSelect,
  label = 'Birth chart: sign numbers and planets',
}: {
  bhavas: ChartHouse[];
  selected?: number;
  onSelect?: (house: number) => void;
  label?: string;
}) {
  return (
    <svg
      className="gu-chart"
      viewBox="0 0 500 500"
      role={onSelect ? 'group' : 'img'}
      aria-label={
        onSelect
          ? label
          : label +
            '. ' +
            bhavas
              .filter((h) => h.grahas.length)
              .map((h) => `House ${h.bhava}, ${rashis[h.rashi]}: ${h.grahas.map(name).join(', ')}`)
              .join('. ')
      }
    >
      <rect x="1" y="1" width="498" height="498" />
      <path d="M1 1L499 499M499 1L1 499M250 1L499 250L250 499L1 250Z" />
      {bhavas.map((house, i) => {
        const [x, y] = anchors[i].map((v) => v * 500);
        const crowded = house.grahas.length > 2;
        // Two-letter names, two to a row, keep busy houses inside their triangle.
        const rows = crowded
          ? Array.from({ length: Math.ceil(house.grahas.length / 2) }, (_, r) =>
              house.grahas
                .slice(r * 2, r * 2 + 2)
                .map((g) => name(g).slice(0, 2))
                .join('  '),
            )
          : house.grahas.map(name);
        const top = y - (rows.length * 18) / 2 + 2;
        return (
          <g
            key={house.bhava}
            {...(onSelect
              ? {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': `House ${house.bhava}, ${rashis[house.rashi]}, ${house.grahas.length ? house.grahas.map(name).join(', ') : 'no planets'}`,
                  'aria-pressed': selected === house.bhava,
                  onClick: () => onSelect(house.bhava),
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(house.bhava);
                    }
                  },
                  className: selected === house.bhava ? 'selected-house' : undefined,
                }
              : {})}
          >
            <circle cx={x} cy={y} r="40" />
            <text x={x} y={top} className="gu-sign-number">
              {house.rashi + 1}
            </text>
            {rows.map((row, j) => (
              <text key={row} x={x} y={top + 19 + j * 18} className="gu-graha" xmlSpace="preserve">
                {row}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
