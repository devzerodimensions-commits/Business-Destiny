'use client';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import type { ChakraSettings } from './chakra';
import defaults from '@/content/default.json';
import { rashis } from '@/lib/vedic-astrology.mjs';
import { skyAt } from '@/lib/gochar.mjs';
import { dms, glyphPath, india, planetName } from './zodiac';

type Sky = ReturnType<typeof skyAt>;
// Aries is centred at the top and the signs run clockwise.
const point = (longitude: number, radius: number) => {
  const angle = ((longitude - 105) * Math.PI) / 180;
  return [radius * Math.cos(angle), radius * Math.sin(angle)] as const;
};
const line = (longitude: number, from: number, to: number) => {
  const [x1, y1] = point(longitude, from);
  const [x2, y2] = point(longitude, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
// Radius of each track, with the angle neighbours on it need to stay apart.
const tracks = [
  { radius: 168, gap: 19.5 },
  { radius: 112, gap: 29 },
];
const sizes: Record<string, number> = { sun: 52, saturn: 56, moon: 40 };
/** Crowded planets are eased apart; each line still points to its true degree. */
function arrange(sky: Sky) {
  const sorted = [...sky].sort((a, b) => a.longitude - b.longitude);
  // Begin after the widest empty arc, so a cluster is never split at 0° Aries.
  let start = 0;
  let widest = -1;
  sorted.forEach((p, i) => {
    const gap = (p.longitude - sorted[(i + sorted.length - 1) % sorted.length].longitude + 360) % 360;
    if (gap > widest) [widest, start] = [gap, i];
  });
  const last = tracks.map(() => -Infinity);
  return sorted.map((_, i) => {
    const p = sorted[(start + i) % sorted.length];
    const longitude = p.longitude + (start + i >= sorted.length ? 360 : 0);
    const needed = tracks.map((t, k) => Math.max(0, last[k] + t.gap - longitude));
    const track = needed[0] <= needed[1] ? 0 : 1;
    last[track] = longitude + needed[track];
    return { ...p, shown: last[track], radius: tracks[track].radius };
  });
}
export default function GocharWheel({
  settings = defaults.chakra,
  link = true,
}: {
  settings?: ChakraSettings;
  link?: boolean;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [selected, setSelected] = useState<string>('');
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 600000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPaused(preference.matches || !settings.autoRotate);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, [settings.autoRotate]);
  const sky = useMemo(() => (now ? arrange(skyAt(now)) : []), [now]);
  const active = sky.find((p) => p.planet === selected);
  return (
    <div
      className="gochar"
      style={
        {
          '--gochar-speed': `${200 / Math.max(settings.speed, 0.01)}s`,
          '--gochar-state': paused || !settings.speed ? 'paused' : 'running',
          '--gochar-turn': settings.direction === 'clockwise' ? '360deg' : '-360deg',
        } as CSSProperties
      }
    >
      <svg
        className="gochar-wheel"
        viewBox="-300 -300 600 600"
        role="group"
        aria-label="Round Gochar chart: where each planet is in the zodiac right now"
        style={{ transform: `scale(${Math.min(settings.scale, 1.05)})` }}
      >
        <defs>
          <radialGradient id="gochar-sky">
            <stop offset="0" stopColor="#0f4273" />
            <stop offset=".62" stopColor="#07294b" />
            <stop offset="1" stopColor="#031a33" />
          </radialGradient>
          <linearGradient id="gochar-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f9dc8e" />
            <stop offset=".5" stopColor="#c78d34" />
            <stop offset="1" stopColor="#f4d27a" />
          </linearGradient>
          {rashis.map((_, i) => {
            // Text on the lower half runs the other way, so it is never mirrored.
            const [x1, y1] = point(i * 30, 262);
            const [x2, y2] = point(i * 30 + 30, 262);
            return <path key={i} id={`gochar-name-${i}`} d={`M${x1} ${y1}A262 262 0 0 1 ${x2} ${y2}`} />;
          })}
        </defs>
        <circle r="292" fill="url(#gochar-sky)" stroke="url(#gochar-gold)" strokeWidth="5" />
        <g className="gochar-spin">
          <g fill="none" stroke="#d9ad5a" strokeOpacity=".55">
            <circle r="248" />
            <circle r="202" strokeOpacity=".9" />
            <circle r="197" strokeOpacity=".4" />
            {rashis.map((_, i) => (
              <path key={i} d={line(i * 30, 58, 286)} strokeOpacity=".32" />
            ))}
            {Array.from({ length: 72 }, (_, i) => (
              <path key={i} d={line(i * 5, i % 6 ? 198 : 190, 202)} strokeOpacity=".7" />
            ))}
          </g>
          {rashis.map((name, i) => {
            const [x, y] = point(i * 30 + 15, 225);
            return (
              <g key={name}>
                <text className="gochar-sign" dy="4">
                  <textPath href={`#gochar-name-${i}`} startOffset="50%" textAnchor="middle">
                    {name}
                  </textPath>
                </text>
                <g transform={`translate(${x} ${y}) rotate(${i * 30}) scale(1.12) translate(-12 -12)`}>
                  <path
                    d={glyphPath(i)}
                    fill="none"
                    stroke="#f4d27a"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            );
          })}
          {sky.map((p) => {
            const [x, y] = point(p.shown, p.radius);
            const [tickX, tickY] = point(p.longitude, 199);
            const size = sizes[p.planet] || 38;
            const name = planetName(p.planet);
            return (
              <g key={p.planet}>
                <path d={`M${x} ${y}L${tickX} ${tickY}`} stroke="#f4d27a" strokeOpacity=".75" />
                <circle cx={tickX} cy={tickY} r="3.4" fill="#f9dc8e" />
                <g transform={`translate(${x} ${y})`}>
                  <g
                    className={'gochar-planet' + (selected === p.planet ? ' selected' : '')}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected === p.planet}
                    aria-label={`${name} in ${rashis[p.rashi]}, ${dms(p.degree)}${p.retrograde ? ', retrograde' : ''}`}
                    onClick={() => setSelected(selected === p.planet ? '' : p.planet)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(selected === p.planet ? '' : p.planet);
                      }
                    }}
                  >
                    <circle className="gochar-halo" cy="-3" r="24" />
                    <image
                      href={`/media/planets/${p.planet}.webp`}
                      x={-size / 2}
                      y={-size / 2 - 3}
                      width={size}
                      height={size}
                    />
                    <text className="gochar-name" y="33">
                      {name}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
        </g>
        <g className="gochar-centre" aria-hidden="true">
          <circle r="56" fill="#041f3b" stroke="url(#gochar-gold)" strokeWidth="2.5" />
          <text y="-16" className="gochar-centre-small">
            {active ? planetName(active.planet).toUpperCase() : 'GOCHAR'}
          </text>
          <text y="8" className="gochar-centre-large">
            {active ? rashis[active.rashi] : now ? india(now, { day: 'numeric', month: 'short' }) : 'Today'}
          </text>
          <text y="28" className="gochar-centre-small">
            {active ? dms(active.degree) + (active.retrograde ? ' · R' : '') : now ? india(now, { year: 'numeric' }) : ''}
          </text>
        </g>
      </svg>
      <div className="gochar-bar">
        <button type="button" onClick={() => setPaused(!paused)} aria-pressed={!paused}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
          {paused ? 'Play' : 'Pause'}
        </button>
        <span role="status">
          {active
            ? `${planetName(active.planet)} in ${rashis[active.rashi]}${active.retrograde ? ', retrograde' : ''}`
            : 'Live planetary positions. Tap a planet.'}
        </span>
        {link && (
          <a href={active ? '/transit/' + active.planet : '/transit'}>
            {active ? 'Details' : 'All transits'}
            <ArrowRight size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
