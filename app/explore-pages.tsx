import { CalculatorPages } from './calculator-pages';
import { HoroscopePages } from './horoscope-pages';
import { TransitPages } from './transit-pages';
import './explore.css';
export default function ExplorePages({ path }: { path: string }) {
  if (path.startsWith('/calculators')) return <CalculatorPages path={path} />;
  if (path.startsWith('/horoscope')) return <HoroscopePages path={path} />;
  return <TransitPages path={path} />;
}
