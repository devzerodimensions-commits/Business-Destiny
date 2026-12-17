import {
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  Hash,
  Heart,
  HeartPulse,
  Hourglass,
  IndianRupee,
  MoonStar,
  Orbit,
  PawPrint,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import { horoscopeMenu } from '@/lib/site-menus.mjs';
const icons: Record<string, typeof Sun> = {
  daily: Sun,
  weekly: CalendarRange,
  monthly: CalendarDays,
  yearly: Orbit,
  'half-yearly': Hourglass,
  love: Heart,
  tarot: Sparkles,
  numerology: Hash,
  chinese: PawPrint,
  'sun-sign': Star,
  'lal-kitab': BookOpen,
  career: BriefcaseBusiness,
  finance: IndianRupee,
  health: HeartPulse,
  education: GraduationCap,
};
/** A small coloured medallion for each kind of horoscope, and for the Panchang. */
export function HoroscopeIcon({ slug, size = 30 }: { slug: string; size?: number }) {
  const Icon = icons[slug] ?? MoonStar;
  const colour = horoscopeMenu.find((h) => h.slug === slug)?.colour ?? '#24466e';
  return (
    <span className="horoscope-icon" style={{ width: size, height: size, backgroundColor: colour }}>
      <Icon size={Math.round(size * 0.54)} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
