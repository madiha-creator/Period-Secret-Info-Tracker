// Answers from real dataset numbers (lib/facts.js). Returns null when the dataset does not cover the question.
import defaultFacts from './facts.js';

const INTENTS = [
  ['luteal', /luteal|after ovulation|second half/i],
  ['ovulation', /ovulat/i],
  ['irregular', /irregular|different (every|each) month|not regular|changes? every month|unpredictable/i],
  ['late', /\blate\b|missed|delay|not (come|came|arrive)|didn.?t come|has not come/i],
  ['length', /(normal|average|usual|typical|how long).{0,30}(cycle|period)|cycle length|how many days.{0,20}(cycle|period)/i],
];
const DOCTOR = 'Ask a doctor if it keeps happening, or if you have pain, very heavy bleeding, or no period for 3 months.';

export function answerFromData(text, facts = defaultFacts) {
  if (!facts) return null;
  const intent = INTENTS.find(([, re]) => re.test(text))?.[0];
  if (!intent) return null;
  const c = facts.cycle;
  const base = `In ${facts.credit} (${facts.cycles} cycles from ${facts.women} women): `;
  if (intent === 'length') return base + `half of the cycles lasted ${c.p25} to ${c.p75} days, and 8 in 10 lasted ${c.p10} to ${c.p90} days. About ${c.pctIn21to35}% were between 21 and 35 days. Your own usual length matters more than any average.`;
  if (intent === 'irregular') return base + `${c.pctOutside21to35}% of cycles were shorter than 21 or longer than 35 days, and one woman's cycle often changed by about ${c.withinSd} days from month to month. Some change is common. ${DOCTOR}`;
  if (intent === 'late') return base + `${c.pctOver35}% of cycles were longer than 35 days and ${c.pctOver45}% were longer than 45 days, so a late period is not rare. ${DOCTOR} The Check tab can guide you.`;
  const o = intent === 'ovulation' ? facts.ovulationDay : facts.lutealLength;
  if (!o) return null;
  const what = intent === 'ovulation' ? `ovulation was estimated around day ${o.median} of the cycle (middle half: day ${o.p25} to ${o.p75})` : `the time after ovulation lasted about ${o.median} days (middle half: ${o.p25} to ${o.p75} days)`;
  return base + `${what}. These women tracked fertility signs, so this is a guide, not a prediction for you.`;
}
