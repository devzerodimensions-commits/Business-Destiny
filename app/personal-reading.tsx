import type { Kundali } from '@grahan/vedic';
import { personalReading } from '@/lib/personal-reading.mjs';
import { rashis, grahas } from '@/lib/vedic-astrology.mjs';
export default function PersonalReading({ chart }: { chart: Kundali }) {
  const reading = personalReading(chart);
  return (
    <section className="personal-reading" id="personal-reading">
      <div className="eyebrow">TRADITIONAL ASTROLOGICAL INTERPRETATION</div>
      <h2>Reflections on your nature and relationships</h2>
      <p className="reading-intro">
        This is a simple, automatically prepared traditional reading based on your
        chart. Compare it with your own experience. It is not a personality test, a
        complete astrological analysis or a definite prediction.
      </p>
      <div className="reading-columns">
        <article>
          <h3>Your potential strengths</h3>
          {reading.themes.map((item) => (
            <div className="reading-theme" key={item.planet.graha}>
              <span className="reading-basis">
                Based on:{' '}
                {item.from === 'lagna'
                  ? `${rashis[chart.lagna.rashi]} ascendant`
                  : `${rashis[chart.grahas.find((g) => g.graha === 'moon')!.rashi]} Moon sign`}
                {' · ruled by '}
                {grahas[item.planet.graha as keyof typeof grahas]} ·{' '}
                {rashis[item.planet.rashi]} · House {item.planet.bhava}
              </span>
              <h4>{item.theme.title}</h4>
              <p>{item.theme.strength}</p>
            </div>
          ))}
        </article>
        <article>
          <h3>Points to notice and improve</h3>
          {reading.themes.map((item) => (
            <div className="reading-theme" key={item.planet.graha}>
              <h4>{item.theme.title}</h4>
              <p>{item.theme.challenge}</p>
              <div className="reading-action">
                <strong>A practical step</strong>
                <p>{item.theme.action}</p>
              </div>
            </div>
          ))}
          <small>
            These are prompts for self-reflection; they do not conclude that you have
            these weaknesses.
          </small>
        </article>
      </div>
      <article className="reading-marriage">
        <span className="eyebrow">MARRIAGE AND RELATIONSHIPS</span>
        <h3>Relationship factors in your chart</h3>
        <div className="reading-marriage-facts">
          <div>
            <span>Sign of the 7th house</span>
            <strong>{rashis[reading.seventh.rashi]}</strong>
          </div>
          <div>
            <span>Lord of the 7th house</span>
            <strong>
              {grahas[reading.seventhLord.graha as keyof typeof grahas]} · House{' '}
              {reading.seventhLord.bhava}
            </strong>
          </div>
          <div>
            <span>Position of Venus</span>
            <strong>
              {rashis[reading.venus.rashi]} · House {reading.venus.bhava}
            </strong>
          </div>
        </div>
        <p>
          In traditional astrology the seventh house and its lord are studied for
          partnership and marriage. In your chart{' '}
          {grahas[reading.seventhLord.graha as keyof typeof grahas]} rules the seventh
          house and is placed in {rashis[reading.seventhLord.rashi]}. The Navamsa sign
          of Venus is {rashis[reading.venus.navamsaRashi]}.
        </p>
        <div className="reading-action">
          <strong>Something to consider in relationships</strong>
          <p>{reading.relationshipTheme}</p>
        </div>
        <p>
          When talking about marriage in practical terms, discuss mutual consent, trust,
          how you resolve disagreements, family expectations and life goals.
        </p>
        <p className="gu-note">
          This is an introductory note on one person’s chart. It cannot reliably say when
          a marriage will happen, whether it will be good or bad, whether there will be a
          separation or what a partner will be like. Guna matching, dasha, transits,
          planetary strength and doshas are not fully assessed here.
        </p>
      </article>
      <details className="reading-method">
        <summary>How is this reading prepared?</summary>
        <p>
          The prompts are chosen from the traditional planetary symbolism of the lord of
          the ascendant and the lord of the Moon sign. If both have the same lord, the
          point is shown only once. The relationship note is based on the lord of the
          seventh house; its calculated position and that of Venus are shown separately.
        </p>
        <p>
          Traditional reference for planetary significations and the seventh house:{' '}
          <a
            href="https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Brihat Parashara Hora Shastra — English translation, chapters 3 and 18
          </a>
          . The reflection questions and practical steps here are simple editorial
          suggestions, not a literal translation of the text.
        </p>
        <p>
          This reading is generated automatically; it is not claimed to have been
          personally reviewed by Tejas Parikh.
        </p>
      </details>
    </section>
  );
}
