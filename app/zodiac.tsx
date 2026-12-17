import { grahas, rashis } from '@/lib/vedic-astrology.mjs';
// Hand-drawn 24 × 24 stroke glyphs, so signs look the same on every device.
const paths = [
  'M12 21V9.5C12 5.5 10.3 3 7.6 3A4 4 0 0 0 3.5 7c0 2.3 1.4 3.8 3 3.8M12 9.5C12 5.5 13.7 3 16.4 3a4 4 0 0 1 4.1 4c0 2.3-1.4 3.8-3 3.8',
  'M4 3c.8 4 3.8 6.2 8 6.2S19.2 7 20 3M12 9.2a5.9 5.9 0 1 0 0 11.8a5.9 5.9 0 1 0 0-11.8',
  'M5 3.2c4.2 2.2 9.8 2.2 14 0M5 20.8c4.2-2.2 9.8-2.2 14 0M9 4.8v14.4M15 4.8v14.4',
  'M9.8 9.3a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20.2 14.7a3 3 0 1 1-6 0a3 3 0 1 1 6 0M3.8 9.3C4.8 4.8 14 3.2 20.5 7.3M20.2 14.7C19.2 19.2 10 20.8 3.5 16.7',
  'M9.5 14.5a3 3 0 1 1-6 0a3 3 0 1 1 6 0M9.2 13C8.2 10.5 7 9 7 6.9a4.6 4.6 0 0 1 9.2 0c0 4-3.7 7.3-3.7 10.8 0 2 1.2 3.1 2.8 3.1s2.9-1 2.9-2.6',
  'M3 5c1.5 0 2.2 1 2.2 2.5V18M5.2 8c0-1.9 1-3 2.3-3s2.2 1.1 2.2 3v10M9.7 8c0-1.9 1-3 2.3-3s2.2 1.1 2.2 3v9c0 2.5 1.6 4 4.3 4M14.2 10.5C15 8.9 16.3 8 17.7 8c1.7 0 2.8 1.3 2.8 3.1 0 4.1-4.2 7.2-8.5 9.4',
  'M3 20.5h18M3 16h6.6A5.3 5.3 0 1 1 14.4 16H21',
  'M3 5c1.5 0 2.2 1 2.2 2.5V18M5.2 8c0-1.9 1-3 2.3-3s2.2 1.1 2.2 3v10M9.7 8c0-1.9 1-3 2.3-3s2.2 1.1 2.2 3v9.5c0 1.7 1 2.7 2.7 2.7H21M18.5 17.5l2.7 2.7-2.7 2.7',
  'M4 20L20 4M12 4h8v8M6.5 10.5l7 7',
  'M3 5c2 0 3 1.5 3 4v8M6 9.5C6 6.7 7.2 5 9 5s3 1.6 3 4.3v7.2c0 2.9-1 4.5-3.3 4.5M12 15.5a3.6 3.6 0 1 1 3.6 3.6C13.6 19.1 12 17.6 12 15.5',
  'M2.5 10.5L6.3 7l3.8 3.5L13.9 7l3.8 3.5L21.5 7M2.5 17L6.3 13.5l3.8 3.5 3.8-3.5 3.8 3.5 3.8-3.5',
  'M6 3c3.6 5.4 3.6 12.6 0 18M18 3c-3.6 5.4-3.6 12.6 0 18M4 12h16',
];
export const glyphPath = (sign: number) => paths[sign];
export function ZodiacGlyph({ sign, size = 28 }: { sign: number; size?: number }) {
  return (
    <svg
      className="zodiac-glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[sign]} />
    </svg>
  );
}
export function PlanetImage({ planet, size = 44 }: { planet: string; size?: number }) {
  return (
    <img
      className="planet-image"
      src={`/media/planets/${planet}.webp`}
      width={size}
      height={size}
      alt=""
      loading="lazy"
    />
  );
}
export const planetName = (planet: string) => grahas[planet as keyof typeof grahas];
export const signSlug = (sign: number) => rashis[sign].toLowerCase();
export const signFromSlug = (slug?: string) =>
  rashis.findIndex((r) => r.toLowerCase() === slug);
export const dms = (degree: number) => {
  const minutes = Math.floor(degree * 60);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
};
export const india = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options }).format(date);
export const shortDate = (date: Date) =>
  india(date, { day: 'numeric', month: 'short', year: 'numeric' });
export const shortTime = (date: Date) =>
  india(date, { hour: 'numeric', minute: '2-digit', hour12: true });
