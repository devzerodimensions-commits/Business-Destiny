import type { Kundali } from '@grahan/vedic';
import { rashis, nakshatras, grahas } from '@/lib/vedic-astrology.mjs';
const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
export function KundaliGuide({
  chart,
  selected,
  onSelect,
}: {
  chart: Kundali;
  selected: number;
  onSelect: (house: number) => void;
}) {
  const house = chart.bhavas[selected - 1];
  const moon = chart.grahas.find((g) => g.graha === 'moon')!;
  const occupants = chart.grahas.filter((g) => g.bhava === selected);
  return (
    <div className="kundali-guide">
      <h4>How to read your Kundali</h4>
      <p>
        The top centre box is the first house (Lagna, or ascendant). The houses then run
        anti-clockwise. The number written in each box is the number of the sign, not the
        number of the house.
      </p>
      <div className="kundali-personal">
        <p>
          <strong>Your ascendant (Lagna):</strong> {rashis[chart.lagna.rashi]},{' '}
          {formatNumber(chart.lagna.degreeInRashi)}°. This is the sign that was
          rising on the eastern horizon when you were born.
        </p>
        <p>
          <strong>Your Moon sign (Rashi):</strong> {rashis[moon.rashi]}. At birth the Moon was
          in house {moon.bhava}, in {nakshatras[moon.nakshatra.index]} Nakshatra, pada{' '}
          {moon.nakshatra.pada}.
        </p>
      </div>
      <p className="kundali-select-label">
        Choose a box in the chart or a house below:
      </p>
      <div
        className="kundali-house-buttons"
        role="group"
        aria-label="Choose a house"
      >
        {chart.bhavas.map((h) => (
          <button
            type="button"
            key={h.bhava}
            aria-pressed={selected === h.bhava}
            onClick={() => onSelect(h.bhava)}
          >
            House {h.bhava}
          </button>
        ))}
      </div>
      <div className="kundali-house-detail" aria-live="polite">
        <h4>
          House {selected} · {rashis[house.rashi]}
        </h4>
        <p>In the chart this sign is number {house.rashi + 1}.</p>
        {occupants.length ? (
          occupants.map((g) => (
            <div className="kundali-planet-detail" key={g.graha}>
              <strong>
                {grahas[g.graha]}
                {g.retrograde ? ' · Retrograde' : ''}
              </strong>
              <p>
                {formatNumber(g.degreeInRashi)}° in {rashis[g.rashi]} ·{' '}
                {nakshatras[g.nakshatra.index]} · Pada{' '}
                {formatNumber(g.nakshatra.pada)}
              </p>
              <p>Navamsa (D9) sign: {rashis[g.navamsaRashi]}</p>
            </div>
          ))
        ) : (
          <p>
            None of the nine planets shown in this calculation is in this house. An empty
            house does not by itself mean a good or bad result.
          </p>
        )}
      </div>
      <details className="kundali-sign-key">
        <summary>Key to the sign numbers</summary>
        <ol>
          {rashis.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </details>
    </div>
  );
}
export function KundaliAccuracy({ chart }: { chart: Kundali }) {
  return (
    <section className="kundali-accuracy">
      <h2>How this is calculated and explained</h2>
      <div className="kundali-explanation-grid">
        <div>
          <h3>What is calculated here?</h3>
          <dl>
            <dt>Sign and degree</dt>
            <dd>Each sign is a 30° division. The degree shows where a planet is within it.</dd>
            <dt>Nakshatra and pada</dt>
            <dd>The sidereal zodiac has 27 Nakshatras. Each Nakshatra has four padas.</dd>
            <dt>House (Bhava)</dt>
            <dd>
              The whole-sign house system is used: the entire ascendant sign is the first
              house, the next sign is the second house, and so on.
            </dd>
            <dt>Retrograde (Vakri)</dt>
            <dd>
              The apparent backward motion of a planet as seen from Earth. It does not mean
              that the planet really reverses in its orbit.
            </dd>
            <dt>Rahu and Ketu</dt>
            <dd>
              These are the points where the Moon’s orbit crosses the Sun’s apparent path;
              they are not physical planets. The mean lunar nodes are used here.
            </dd>
            <dt>Navamsa (D9)</dt>
            <dd>A traditional divisional position found by dividing each sign into nine parts.</dd>
          </dl>
        </div>
        <div>
          <h3>What does the accuracy depend on?</h3>
          <p>
            The result depends on the date of birth, time and city you provide. If the time is
            wrong, the ascendant, houses and other details can change.
          </p>
          <p>
            The latitude and longitude of the city centre are used. For a closer comparison, ask
            an expert to check the chart with your exact birthplace and birth time.
          </p>
          <p>
            Lahiri ayanamsa: {formatNumber(chart.ayanamsa)}°. The birth time is converted using
            the timezone of the selected city. For older dates, the timezone rules recorded
            for that period are used.
          </p>
          <p>
            Calculation source:{' '}
            <a
              href="https://github.com/svarbhanu/grahan"
              target="_blank"
              rel="noreferrer"
            >
              Grahan’s open calculation engine and method
            </a>
            . Tests compare the planetary positions and ascendant with published Swiss Ephemeris
            references. Charts that use another ayanamsa or house system may differ.
          </p>
          <div className="kundali-honesty">
            <strong>Calculation and prediction are different</strong>
            <p>
              This section explains the calculated planetary positions at birth. Astrological
              interpretation is based on traditional beliefs; it has not been scientifically
              proven to determine a person’s future reliably. No definite claims are made here
              about success, marriage, illness, lifespan or wealth.
            </p>
            <p><a href="https://spaceplace.nasa.gov/constellations/en/" target="_blank" rel="noreferrer">The difference between astronomy and astrology — NASA</a></p>
          </div>
        </div>
      </div>
    </section>
  );
}
