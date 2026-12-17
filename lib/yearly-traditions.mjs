// Tarot and Chinese zodiac material for the yearly pages. Original wording.
import { dateFromJulianDay, julianDayFromDate } from '@grahan/core';
import { longitudeAt } from './gochar.mjs';
import { digitSum } from './numerology.mjs';
/** Traditional zodiac correspondences of the Major Arcana, Aries to Pisces. */
export const signCards = [
  ['IV', 'The Emperor', 'Structure and command', 'Set rules you are willing to follow yourself. Clear ownership of each task brings the best of this card.'],
  ['V', 'The Hierophant', 'Tested knowledge', 'Learn from people who have done it before. Training, certification and tradition support you.'],
  ['VI', 'The Lovers', 'A choice with heart', 'Choose partners whose values match yours. Decide fully, then stop comparing.'],
  ['VII', 'The Chariot', 'Focused movement', 'Hold opposing pulls together and drive in one direction. Finish one journey before the next.'],
  ['VIII', 'Strength', 'Calm courage', 'Gentle persistence wins more than force. Lead with warmth, especially when you feel provoked.'],
  ['IX', 'The Hermit', 'Quiet expertise', 'Protect time for study and review. Your considered opinion becomes valuable to others.'],
  ['XI', 'Justice', 'Fair balance', 'Keep records, honour contracts and weigh both sides. Straight dealing pays this year.'],
  ['XIII', 'Death', 'A clean ending', 'This card means transformation, not loss of life. Close what is finished so the next phase has room.'],
  ['XIV', 'Temperance', 'The right mixture', 'Blend ambition with rest. Steady adjustments work better than dramatic ones.'],
  ['XV', 'The Devil', 'Loosening a grip', 'Notice where habit, debt or status is making your choices. Naming it gives you back control.'],
  ['XVII', 'The Star', 'Renewed hope', 'Share the long-term vision and let people help. Recovery and goodwill grow from openness.'],
  ['XVIII', 'The Moon', 'Trust, then verify', 'Feelings are strong and facts may be unclear. Listen to intuition and confirm before you sign.'],
].map(([number, name, theme, text]) => ({ number, name, theme, text }));
const majors = {
  9: ['IX', 'The Hermit', 'a year for reflection, study and careful decisions'],
  10: ['X', 'Wheel of Fortune', 'a year of turning points, when readiness matters more than certainty'],
  11: ['XI', 'Justice', 'a year that rewards fairness, contracts kept and honest accounts'],
  12: ['XII', 'The Hanged Man', 'a year to pause, look from a new angle and let go of one fixed idea'],
  13: ['XIII', 'Death', 'a year of endings that make room for renewal'],
  14: ['XIV', 'Temperance', 'a year for patience, balance and steady blending'],
  15: ['XV', 'The Devil', 'a year to examine habits, debts and attachments'],
  16: ['XVI', 'The Tower', 'a year that tests weak foundations, so strengthen them early'],
  17: ['XVII', 'The Star', 'a year of healing, ideas and renewed hope'],
  18: ['XVIII', 'The Moon', 'a year to trust intuition and check the facts'],
  19: ['XIX', 'The Sun', 'a year of visibility, warmth and good energy'],
  20: ['XX', 'Judgement', 'a year to review, forgive and answer a calling'],
  21: ['XXI', 'The World', 'a year of completion and wider horizons'],
};
/** The collective tarot card of a year: the sum of its digits. */
export function yearCard(year) {
  const [number, name, text] = majors[digitSum(year)] ?? majors[10];
  return { number, name, text };
}
const animals = [
  ['Rat', 'Quick-witted, thrifty and alert to opportunity.'],
  ['Ox', 'Dependable, patient and strong under load.'],
  ['Tiger', 'Bold, magnetic and quick to defend others.'],
  ['Rabbit', 'Tactful, careful and refined in taste.'],
  ['Dragon', 'Ambitious, confident and generous with energy.'],
  ['Snake', 'Thoughtful, private and strategic.'],
  ['Horse', 'Free-moving, sociable and hard-working.'],
  ['Goat', 'Creative, kind and attentive to beauty.'],
  ['Monkey', 'Inventive, playful and good at solving problems.'],
  ['Rooster', 'Organised, observant and direct.'],
  ['Dog', 'Loyal, fair and protective of principles.'],
  ['Pig', 'Generous, sincere and fond of comfort.'],
].map(([name, nature]) => ({ name, nature }));
export { animals };
const elements = ['Metal', 'Water', 'Wood', 'Fire', 'Earth'];
export const chineseYear = (year) => ({
  animal: (((year - 4) % 12) + 12) % 12,
  element: elements[Math.floor((((year % 10) + 10) % 10) / 2)],
});
const bonds = {
  own: ['Your own year', 3, 'Your birth animal’s year, called Ben Ming Nian. Attention is on you, so avoid showy risks, look after your health and mark the year with service. Wearing red is the customary protection.'],
  clash: ['Opposite sign', 2, 'The year’s animal sits opposite yours. Expect movement: a change of role, home or routine. Choose the change yourself where you can, and keep agreements in writing.'],
  ally: ['Trine ally', 5, 'You belong to the same group of three as the year’s animal. Support is easier to find, introductions lead somewhere and shared projects gather pace.'],
  friend: ['Secret friend', 5, 'The year’s animal is your traditional secret friend. Help arrives quietly through one good relationship. A favourable time for partnership and family matters.'],
  harm: ['Uneasy match', 2, 'Small misunderstandings can grow if ignored. Keep expectations clear, avoid gossip and double-check details before you commit.'],
  neutral: ['Steady year', 4, 'No strong tie helps or hinders you. Results follow effort closely, which makes it a useful year for skills, savings and patient progress.'],
};
/** How an animal sign relates to the animal of a year, by the usual groupings. */
export function chineseOutlook(animal, year) {
  const ruler = chineseYear(year).animal;
  const gap = (animal - ruler + 12) % 12;
  const key =
    gap === 0
      ? 'own'
      : gap === 6
        ? 'clash'
        : gap === 4 || gap === 8
          ? 'ally'
          : (animal + ruler) % 12 === 1
            ? 'friend'
            : (animal + ruler) % 12 === 7
              ? 'harm'
              : 'neutral';
  const [title, score, text] = bonds[key];
  return { key, title: String(title), score: Number(score), text: String(text) };
}
// Browser calendar data can be a day out when the new moon falls near midnight in
// Beijing (2027 is one such year), so it only picks the month; the Moon sets the day.
const listed = (day) =>
  Number(
    new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric', timeZone: 'Asia/Shanghai' })
      .formatToParts(new Date(day + 'T12:00:00+08:00'))
      .find((p) => p.type === 'relatedYear')?.value,
  );
const elongation = (jd) => {
  const gap = longitudeAt('moon', jd) - longitudeAt('sun', jd);
  return ((gap + 540) % 360) - 180;
};
/** First day of a Chinese year (Lunar New Year) as an ISO date. */
export function lunarNewYear(year) {
  let hint = `${year}-02-04`;
  for (let i = 0; i < 40; i++) {
    const day = new Date(Date.UTC(year, 0, 20 + i)).toISOString().slice(0, 10);
    if (listed(day) === year) {
      hint = day;
      break;
    }
  }
  let from = julianDayFromDate(new Date(hint + 'T00:00:00+08:00')) - 2;
  let to = from + 5;
  while (to - from > 1 / 86400) {
    const middle = (from + to) / 2;
    if (elongation(middle) < 0) from = middle;
    else to = middle;
  }
  return new Date(+dateFromJulianDay(to) + 8 * 3600000).toISOString().slice(0, 10);
}
/** Chinese year of a birth date. It begins at Lunar New Year, not on 1 January. */
export function chineseYearOf(date) {
  const year = Number(date.slice(0, 4));
  return date >= lunarNewYear(year) ? year : year - 1;
}
