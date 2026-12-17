// Traditional numerology: Chaldean letters for names, Vedic planet rulers for numbers.
export const reduce = (n, master = false) => {
  n = Math.abs(Math.trunc(n));
  while (n > 9 && !(master && (n === 11 || n === 22 || n === 33)))
    n = [...String(n)].reduce((a, b) => a + Number(b), 0);
  return n;
};
const digits = (value) => [...String(value)].filter((c) => /\d/.test(c)).map(Number);
export const digitSum = (value) => digits(value).reduce((a, b) => a + b, 0);
const chaldean = Object.fromEntries(
  ['AIJQY', 'BKR', 'CGLS', 'DMT', 'EHNX', 'UVW', 'OZ', 'FP'].flatMap((letters, i) =>
    [...letters].map((l) => [l, i + 1]),
  ),
);
export const letterValue = (letter) => chaldean[letter.toUpperCase()] || 0;
/** Plain A–Z letters; accents are folded so José and Jose agree. */
export const cleanName = (name) =>
  String(name).normalize('NFD').replace(/[^a-zA-Z]/g, '').toUpperCase();
export const nameTotal = (name, pick = () => true) =>
  [...cleanName(name)].filter(pick).reduce((sum, l) => sum + letterValue(l), 0);
const vowel = (l) => 'AEIOU'.includes(l);
export const soulNumber = (name) => reduce(nameTotal(name, vowel));
export const personalityNumber = (name) => reduce(nameTotal(name, (l) => !vowel(l)));
export const dayNumber = (date) => reduce(Number(date.slice(8, 10)));
export const destinyNumber = (date) => reduce(digitSum(date));
export const personalYear = (date, year) => reduce(digitSum(date.slice(5)) + digitSum(year));
export const numbers = {
  1: {
    planet: 'Sun',
    title: 'The leader',
    traits: 'Independent, decisive and comfortable taking the first step.',
    watch: 'Leave room for other opinions and share the credit.',
    work: 'Founding, management, government work and public roles.',
    friends: [1, 2, 3, 5, 6, 9],
    enemies: [8],
    day: 'Sunday',
    colours: [['Gold', '#d4a017'], ['Yellow', '#f2c230'], ['Orange', '#ef8a2b']],
    avoid: [['Black', '#1b1b1b'], ['Dark blue', '#14284b']],
    year: 'A fresh cycle opens. Start the venture, set the direction and back your own judgement.',
  },
  2: {
    planet: 'Moon',
    title: 'The diplomat',
    traits: 'Perceptive, cooperative and good at sensing what people need.',
    watch: 'Do not let a passing mood decide a lasting matter.',
    work: 'Partnerships, hospitality, care, public relations and liquids.',
    friends: [1, 2, 3, 5],
    enemies: [4, 8, 9],
    day: 'Monday',
    colours: [['White', '#f7f7f2'], ['Cream', '#f3e6c4'], ['Sea green', '#5fae97']],
    avoid: [['Black', '#1b1b1b'], ['Deep red', '#8f1d21']],
    year: 'A year for patience and partnership. Let seeds grow and repair important relationships.',
  },
  3: {
    planet: 'Jupiter',
    title: 'The guide',
    traits: 'Optimistic, principled and happiest when teaching or planning.',
    watch: 'Avoid over-promising or lecturing.',
    work: 'Education, advisory, finance, publishing and administration.',
    friends: [1, 2, 3, 5, 7],
    enemies: [6],
    day: 'Thursday',
    colours: [['Yellow', '#f2c230'], ['Saffron', '#f08a24'], ['Cream', '#f3e6c4']],
    avoid: [['Dark grey', '#4a4e54'], ['Black', '#1b1b1b']],
    year: 'Expression and growth. Teach, publish, network and enjoy creative work.',
  },
  4: {
    planet: 'Rahu',
    title: 'The unconventional builder',
    traits: 'Practical, original and able to see what others overlook.',
    watch: 'Keep routines; sudden changes unsettle good work.',
    work: 'Technology, engineering, logistics, research and reform.',
    friends: [1, 5, 6, 7],
    enemies: [2, 4, 8, 9],
    day: 'Saturday',
    colours: [['Electric blue', '#2f6fd0'], ['Grey', '#8d949c'], ['Khaki', '#b5a36a']],
    avoid: [['Black', '#1b1b1b'], ['Bright red', '#d12b2b']],
    year: 'Structure and effort. Put systems, documents and savings on solid ground.',
  },
  5: {
    planet: 'Mercury',
    title: 'The communicator',
    traits: 'Quick, adaptable and a natural trader of ideas.',
    watch: 'Finish one thing before chasing the next.',
    work: 'Trade, marketing, accounts, media, travel and software.',
    friends: [1, 2, 3, 5, 6],
    enemies: [],
    day: 'Wednesday',
    colours: [['Green', '#3c9b57'], ['Light grey', '#c6ccd2'], ['Turquoise', '#3bb0b3']],
    avoid: [['Dark red', '#8f1d21'], ['Black', '#1b1b1b']],
    year: 'Movement and change. Travel, new markets and flexible plans suit this year.',
  },
  6: {
    planet: 'Venus',
    title: 'The harmoniser',
    traits: 'Warm, tasteful and devoted to family, comfort and beauty.',
    watch: 'Balance generosity with a budget.',
    work: 'Design, fashion, hospitality, jewellery, arts and luxury goods.',
    friends: [1, 5, 6, 7],
    enemies: [3],
    day: 'Friday',
    colours: [['White', '#f7f7f2'], ['Pink', '#e9a6b8'], ['Light blue', '#a6cbe8']],
    avoid: [['Yellow', '#f2c230'], ['Purple', '#6d4a91']],
    year: 'Home, marriage, comfort and responsibility come first. Beautify and reconcile.',
  },
  7: {
    planet: 'Ketu',
    title: 'The seeker',
    traits: 'Reflective, intuitive and drawn to depth over noise.',
    watch: 'Share your thoughts before others have to guess.',
    work: 'Research, analysis, healing, spirituality and specialist skills.',
    friends: [1, 3, 4, 5, 6],
    enemies: [],
    day: 'Monday',
    colours: [['Light green', '#9ccf9a'], ['White', '#f7f7f2'], ['Pale yellow', '#f6e69a']],
    avoid: [['Black', '#1b1b1b'], ['Dark brown', '#4e3524']],
    year: 'Study, reflection and quality. Step back, analyse and deepen your expertise.',
  },
  8: {
    planet: 'Saturn',
    title: 'The organiser',
    traits: 'Disciplined, serious and built for long distances.',
    watch: 'Delays are not defeat; make time for rest and warmth.',
    work: 'Industry, real estate, law, metals, oil and large operations.',
    friends: [3, 5, 6, 7],
    enemies: [1, 2, 4, 8],
    day: 'Saturday',
    colours: [['Navy blue', '#17375e'], ['Grey', '#8d949c'], ['Dark green', '#22543d']],
    avoid: [['Bright red', '#d12b2b'], ['Orange', '#ef8a2b']],
    year: 'Work, money and authority. Results follow discipline and fair dealing.',
  },
  9: {
    planet: 'Mars',
    title: 'The champion',
    traits: 'Courageous, energetic and protective of people and principles.',
    watch: 'Channel anger into action that helps.',
    work: 'Engineering, defence, medicine, property, sport and machinery.',
    friends: [1, 3, 5],
    enemies: [2, 4],
    day: 'Tuesday',
    colours: [['Red', '#c8322f'], ['Maroon', '#7d1f2a'], ['Coral', '#f0776a']],
    avoid: [['Black', '#1b1b1b'], ['Cream', '#f3e6c4']],
    year: 'Completion. Finish, forgive and clear space for the cycle that begins next year.',
  },
};
export const relation = (a, b) =>
  numbers[a].enemies.includes(b) ? 'unfavourable' : numbers[a].friends.includes(b) ? 'favourable' : 'neutral';
/** Calendar days of one month, judged by their own root number. */
export function monthDays(number, month) {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => ({
    day: i + 1,
    weekday: new Date(Date.UTC(y, m - 1, i + 1)).getUTCDay(),
    number: reduce(i + 1),
    relation: relation(number, reduce(i + 1)),
  }));
}
export const loShuLayout = [4, 9, 2, 3, 5, 7, 8, 1, 6];
export const loShuPlanes = [
  ['Mind plane', [4, 9, 2], 'Memory, planning and learning'],
  ['Emotional plane', [3, 5, 7], 'Feeling, faith and expression'],
  ['Practical plane', [8, 1, 6], 'Work with the hands, money and results'],
  ['Thought plane', [4, 3, 8], 'Ideas and organisation'],
  ['Will plane', [9, 5, 1], 'Determination and persistence'],
  ['Action plane', [2, 7, 6], 'Putting plans into motion'],
  ['Golden plane', [4, 5, 6], 'Balance and steady success'],
  ['Silver plane', [2, 5, 8], 'Property and patience'],
];
export const loShuMissing = {
  1: 'Practise speaking up and introducing yourself.',
  2: 'Build patience and listen for what is unsaid.',
  3: 'Keep learning with teachers, books and regular study.',
  4: 'Use checklists and fixed routines.',
  5: 'Create balance with a steady daily rhythm.',
  6: 'Give time to family, home and comfort.',
  7: 'Make space for quiet, reflection and faith.',
  8: 'Track money and finish what you begin.',
  9: 'Exercise and support a cause you care about.',
};
/** Kua number by birth year and gender (solar year from 4 February). */
export function kuaNumber(date, gender) {
  let year = Number(date.slice(0, 4));
  if (date.slice(5) < '02-04') year -= 1;
  const y = reduce(digitSum(year));
  const kua = reduce(gender === 'male' ? 11 - y : 4 + y);
  return kua === 5 ? (gender === 'male' ? 2 : 8) : kua;
}
/** The four pinnacle periods; the first lasts 36 minus the destiny number. */
export function pinnacles(date) {
  const [y, m, d] = date.split('-').map((v) => reduce(digitSum(v)));
  const first = 36 - destinyNumber(date);
  const values = [reduce(m + d), reduce(d + y)];
  values.push(reduce(values[0] + values[1]), reduce(m + y));
  return values.map((number, i) => ({
    number,
    from: i ? first + (i - 1) * 9 : 0,
    to: i < 3 ? first + i * 9 : null,
  }));
}
export function flames(a, b) {
  const left = [...cleanName(a)],
    right = [...cleanName(b)];
  for (let i = left.length - 1; i >= 0; i--) {
    const j = right.indexOf(left[i]);
    if (j >= 0) {
      left.splice(i, 1);
      right.splice(j, 1);
    }
  }
  const count = left.length + right.length;
  const results = ['Friends', 'Love', 'Affection', 'Marriage', 'Enemies', 'Siblings'];
  if (!count) return { count, result: 'Love', identical: true };
  let at = 0;
  while (results.length > 1) {
    at = (at + count - 1) % results.length;
    results.splice(at, 1);
  }
  return { count, result: results[0], identical: false };
}
/** A playful, repeatable score: same pair, either order, same answer. */
export function loveScore(a, b) {
  const [x, y] = [cleanName(a), cleanName(b)];
  const harmony = relation(reduce(nameTotal(x)), reduce(nameTotal(y)));
  const shared = new Set([...x].filter((l) => y.includes(l))).size;
  const base = { favourable: 68, neutral: 54, unfavourable: 42 }[harmony];
  return Math.min(98, base + shared * 4 + ((nameTotal(x) + nameTotal(y)) % 13));
}
