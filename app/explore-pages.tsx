import { CalculatorPages } from './calculator-pages';
import { HoroscopePages } from './horoscope-pages';
import { TransitPages } from './transit-pages';
import type { Content } from './page';
import './explore.css';
export default function ExplorePages({ path, c }: { path: string; c: Content }) {
  if (path.startsWith('/calculators')) return <CalculatorPages path={path} c={c} />;
  if (path.startsWith('/horoscope')) return <HoroscopePages path={path} />;
  return <TransitPages path={path} />;
}
