import type { cities } from '@/lib/vedic-astrology.mjs';
export function CityOptions({ places }: { places: typeof cities }) {
  return [...new Set(places.map((p) => p.region))].map((region) => (
    <optgroup key={region} label={region}>
      {places
        .filter((p) => p.region === region)
        .map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
    </optgroup>
  ));
}
