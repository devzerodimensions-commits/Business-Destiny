// Conventional sign rulerships; the reading uses planet symbolism as reflection,
// not as a verified assessment of a person's traits or future.
export const signLords = [
  'mars',
  'venus',
  'mercury',
  'moon',
  'sun',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'saturn',
  'jupiter',
];
export const planetThemes = {
  sun: {
    title: 'Confidence and responsibility',
    strength:
      'Taking the lead, holding a clear point of view and accepting responsibility are strengths to reflect on, drawn from the traditional symbolism of the Sun.',
    challenge:
      'Notice whether you sometimes give your own view too much weight, or find criticism hard to accept.',
    action: 'Before deciding, listen to another perspective and ask for feedback.',
    relationship:
      'An open conversation about respect, appreciation and sharing responsibility can be helpful.',
  },
  moon: {
    title: 'Sensitivity and care',
    strength:
      'Understanding how others feel, caring for them and building connection are strengths to reflect on, drawn from the traditional symbolism of the Moon.',
    challenge:
      'Notice whether your decisions shift with your mood, or whether you carry too much of what others feel.',
    action: 'Write down what you feel, take the rest you need and keep personal boundaries clear.',
    relationship:
      'Attention to emotional security, listening well and stating your own needs clearly can help.',
  },
  mars: {
    title: 'Initiative and drive',
    strength:
      'Taking initiative, standing up to a challenge and putting energy into action are strengths to reflect on, drawn from the traditional symbolism of Mars.',
    challenge:
      'Notice whether haste, competitiveness or a sharp response appears when there is disagreement.',
    action: 'Pause before a major decision and channel your energy into steady, regular work.',
    relationship:
      'A calm pause during disagreements, clear boundaries and mutual consent are important.',
  },
  mercury: {
    title: 'Thinking and communication',
    strength:
      'Learning, explaining ideas and analysing different options are strengths to reflect on, drawn from the traditional symbolism of Mercury.',
    challenge: 'Notice whether overthinking delays decisions, or your direction changes often.',
    action: 'For each decision, set three key points and one reasonable deadline.',
    relationship:
      'Clear communication, asking questions instead of assuming, and understanding each other can help.',
  },
  jupiter: {
    title: 'Knowledge and guidance',
    strength:
      'A broad outlook, willingness to learn and guiding others are strengths to reflect on, drawn from the traditional symbolism of Jupiter.',
    challenge:
      'Notice whether you become over-optimistic, promise too much or hold too firmly to your beliefs.',
    action: 'Check the facts alongside your hopes, and choose a small step you can complete.',
    relationship:
      'A realistic discussion about shared values, life goals and commitments can be useful.',
  },
  venus: {
    title: 'Balance and relationship skills',
    strength:
      'Cooperation, a sense of beauty and keeping balance in relationships are strengths to reflect on, drawn from the traditional symbolism of Venus.',
    challenge:
      'Notice whether you set aside your own needs to please everyone, or avoid difficult conversations.',
    action: 'Practise saying no politely and expressing your own needs directly.',
    relationship:
      'It can help to talk about affection, mutual respect and a fair balance of give and take.',
  },
  saturn: {
    title: 'Patience and discipline',
    strength:
      'Patience, regularity and staying with long-term work are strengths to reflect on, drawn from the traditional symbolism of Saturn.',
    challenge:
      'Notice whether you are too hard on yourself, fear failure or take on responsibility without rest.',
    action: 'Set small goals, keep time for rest and accept help when you need it.',
    relationship:
      'Expressing feelings alongside duties, and balancing time for work and relationships, can help.',
  },
};
export function personalReading(chart) {
  const moon = chart.grahas.find((g) => g.graha === 'moon');
  const lagnaLord = chart.grahas.find(
    (g) => g.graha === signLords[chart.lagna.rashi],
  );
  const moonLord = chart.grahas.find((g) => g.graha === signLords[moon.rashi]);
  const seventh = chart.bhavas.find((h) => h.bhava === 7);
  const seventhLord = chart.grahas.find(
    (g) => g.graha === signLords[seventh.rashi],
  );
  const venus = chart.grahas.find((g) => g.graha === 'venus');
  const themes = [
    { planet: lagnaLord, from: 'lagna', theme: planetThemes[lagnaLord.graha] },
  ];
  if (moonLord.graha !== lagnaLord.graha)
    themes.push({
      planet: moonLord,
      from: 'moon',
      theme: planetThemes[moonLord.graha],
    });
  return {
    themes,
    seventh,
    seventhLord,
    venus,
    relationshipTheme: planetThemes[seventhLord.graha].relationship,
  };
}
