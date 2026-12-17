import { panchangAtSunrise, kundali } from '@grahan/vedic';
import { dateFromZonedTime } from '@grahan/core';

const IST = 'Asia/Kolkata';
const list = (region, timezone, rows) =>
  rows
    .trim()
    .split('\n')
    .map((row) => {
      const [name, latitude, longitude, zone] = row.split('|').map((v) => v.trim());
      return {
        id: name.toLowerCase().replace(/[^a-z]+/g, '-'),
        name,
        region,
        latitude: Number(latitude),
        longitude: Number(longitude),
        timezone: zone || timezone,
      };
    });
// City-centre coordinates. Indian cities share one civil timezone.
export const cities = [
  ...list(
    'Gujarat',
    IST,
    `Ahmedabad|23.0225|72.5714
Surat|21.1702|72.8311
Vadodara|22.3072|73.1812
Rajkot|22.3039|70.8022
Gandhinagar|23.2156|72.6369
Bhavnagar|21.7645|72.1519
Jamnagar|22.4707|70.0577
Junagadh|21.5222|70.4579
Bhuj|23.242|69.6669
Anand|22.5645|72.9289
Mehsana|23.588|72.3693
Valsad|20.5992|72.9342
Bharuch|21.7051|72.9959
Morbi|22.8173|70.8377
Navsari|20.9467|72.952
Porbandar|21.6417|69.6293
Vapi|20.3893|72.9106
Palanpur|24.1725|72.4381
Nadiad|22.6916|72.8634
Surendranagar|22.7201|71.6495`,
  ),
  ...list(
    'Rest of India',
    IST,
    `Agra|27.1767|78.0081
Ajmer|26.4499|74.6399
Amritsar|31.634|74.8723
Bengaluru|12.9716|77.5946
Bhopal|23.2599|77.4126
Bhubaneswar|20.2961|85.8245
Chandigarh|30.7333|76.7794
Chennai|13.0827|80.2707
Coimbatore|11.0168|76.9558
Dehradun|30.3165|78.0322
Delhi|28.6139|77.209
Faridabad|28.4089|77.3178
Goa (Panaji)|15.4909|73.8278
Guwahati|26.1445|91.7362
Gwalior|26.2183|78.1828
Hyderabad|17.385|78.4867
Indore|22.7196|75.8577
Jabalpur|23.1815|79.9864
Jaipur|26.9124|75.7873
Jammu|32.7266|74.857
Jamshedpur|22.8046|86.2029
Jodhpur|26.2389|73.0243
Kanpur|26.4499|80.3319
Kochi|9.9312|76.2673
Kolhapur|16.705|74.2433
Kolkata|22.5726|88.3639
Kota|25.2138|75.8648
Lucknow|26.8467|80.9462
Ludhiana|30.901|75.8573
Madurai|9.9252|78.1198
Mangaluru|12.9141|74.856
Meerut|28.9845|77.7064
Mumbai|19.076|72.8777
Mysuru|12.2958|76.6394
Nagpur|21.1458|79.0882
Nashik|19.9975|73.7898
Patna|25.5941|85.1376
Prayagraj|25.4358|81.8463
Pune|18.5204|73.8567
Raipur|21.2514|81.6296
Ranchi|23.3441|85.3096
Shimla|31.1048|77.1734
Srinagar|34.0837|74.7973
Thane|19.2183|72.9781
Thiruvananthapuram|8.5241|76.9366
Tiruchirappalli|10.7905|78.7047
Udaipur|24.5854|73.7125
Ujjain|23.1765|75.7885
Varanasi|25.3176|82.9739
Vijayawada|16.5062|80.648
Visakhapatnam|17.6868|83.2185`,
  ),
];
export const places = [
  ...cities,
  ...list(
    'International',
    'UTC',
    `Abu Dhabi|24.4539|54.3773|Asia/Dubai
Auckland|-36.8509|174.7645|Pacific/Auckland
Bangkok|13.7563|100.5018|Asia/Bangkok
Chicago|41.8781|-87.6298|America/Chicago
Colombo|6.9271|79.8612|Asia/Colombo
Dhaka|23.8103|90.4125|Asia/Dhaka
Doha|25.2854|51.531|Asia/Qatar
Dubai|25.2048|55.2708|Asia/Dubai
Hong Kong|22.3193|114.1694|Asia/Hong_Kong
Houston|29.7604|-95.3698|America/Chicago
Johannesburg|-26.2041|28.0473|Africa/Johannesburg
Karachi|24.8607|67.0011|Asia/Karachi
Kathmandu|27.7172|85.324|Asia/Kathmandu
Kuala Lumpur|3.139|101.6869|Asia/Kuala_Lumpur
Kuwait City|29.3759|47.9774|Asia/Kuwait
London|51.5072|-0.1276|Europe/London
Los Angeles|34.0522|-118.2437|America/Los_Angeles
Melbourne|-37.8136|144.9631|Australia/Melbourne
Muscat|23.588|58.3829|Asia/Muscat
Nairobi|-1.2921|36.8219|Africa/Nairobi
New York|40.7128|-74.006|America/New_York
San Francisco|37.7749|-122.4194|America/Los_Angeles
Singapore|1.3521|103.8198|Asia/Singapore
Sydney|-33.8688|151.2093|Australia/Sydney
Toronto|43.6532|-79.3832|America/Toronto
Vancouver|49.2827|-123.1207|America/Vancouver`,
  ),
];
/** Western sign names, followed by the Sanskrit names used in Vedic charts. */
export const rashis = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];
export const rashiSanskrit = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrishchika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
];
export const nakshatras = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
];
export const yogas = [
  'Vishkambha',
  'Priti',
  'Ayushman',
  'Saubhagya',
  'Shobhana',
  'Atiganda',
  'Sukarma',
  'Dhriti',
  'Shula',
  'Ganda',
  'Vriddhi',
  'Dhruva',
  'Vyaghata',
  'Harshana',
  'Vajra',
  'Siddhi',
  'Vyatipata',
  'Variyana',
  'Parigha',
  'Shiva',
  'Siddha',
  'Sadhya',
  'Shubha',
  'Shukla',
  'Brahma',
  'Indra',
  'Vaidhriti',
];
export const grahas = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};
export const karanas = {
  Bava: 'Bava',
  Balava: 'Balava',
  Kaulava: 'Kaulava',
  Taitila: 'Taitila',
  Gara: 'Gara',
  Vanija: 'Vanija',
  Vishti: 'Vishti (Bhadra)',
  Kimstughna: 'Kimstughna',
  Shakuni: 'Shakuni',
  Chatushpada: 'Chatushpada',
  Naga: 'Naga',
};
export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const tithis = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
];
export function tithiName(index) {
  return index === 14
    ? 'Purnima (Full Moon)'
    : index === 29
      ? 'Amavasya (New Moon)'
      : tithis[index % 15];
}
export function indiaDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
export function validatedDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Please choose a valid date.');
  const d = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== value)
    throw Error('Please choose a valid date.');
  if (d.getUTCFullYear() < 1900 || d.getUTCFullYear() > 2100)
    throw Error('The date must be between 1900 and 2100.');
  return d;
}
export function getCity(id) {
  const city = places.find((c) => c.id === id);
  if (!city) throw Error('Please choose a city from the list.');
  return city;
}
export function calculatePanchang(value, cityId) {
  const d = validatedDate(value);
  const city = getCity(cityId);
  return panchangAtSunrise({
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
  });
}
/** The exact birth instant, using the timezone rules in force at that place and time. */
export function birthInstant(value, time, cityId) {
  validatedDate(value);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error('Please enter a valid time of birth.');
  const [year, month, day] = value.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const date = dateFromZonedTime(
    { year, month, day, hour, minute, second: 0 },
    getCity(cityId).timezone,
  );
  if (date > new Date()) throw Error('The date and time of birth cannot be in the future.');
  return date;
}
export function calculateBirthChart(value, time, cityId) {
  const date = birthInstant(value, time, cityId);
  const city = getCity(cityId);
  return kundali({ date, latitude: city.latitude, longitude: city.longitude });
}
