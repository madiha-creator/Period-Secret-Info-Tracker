// Guidance only, never a diagnosis. Have a doctor review these rules before real use.
export const QUESTIONS = [
  { id: 'late', label: 'Is your period late?', options: [['no','No'],['under7','Less than 7 days'],['over7','7 days or more'],['over90','3 months or more']] },
  { id: 'bleeding', label: 'Bleeding', options: [['normal','Normal / none'],['long','Lasting more than 7 days'],['veryheavy','Soaking a pad every hour for 2+ hours','flag']] },
  { id: 'pain', label: 'How bad is the pain?', options: [['none','None'],['mild','Mild'],['strong','Stops daily activities'],['severe','Sudden or unbearable','flag']] },
  { id: 'where', label: 'Where is the pain?', multi: true, options: [['tummy','Tummy'],['back','Back'],['head','Head']] },
  { id: 'mood', label: 'Mood', multi: true, options: [['angry','Angry'],['crying','Crying'],['tired','Tired']] },
  { id: 'discharge', label: 'Discharge', options: [['clear','Clear or white, no smell'],['clumpy','Thick and clumpy, or itchy'],['coloured','Yellow, green or grey, or bad smell']] },
  { id: 'warning', label: 'Any of these?', multi: true, options: [['faint','Fainted or very dizzy','flag'],['fever','Fever with tummy pain','flag']] },
];

// Shown on every result: when to stop self-care and get help.
export const URGENT_SIGNS = [
  'Soaking a pad every hour for 2 hours or more',
  'Sudden or unbearable pain',
  'Fainting or feeling very dizzy',
  'Fever together with tummy pain',
];

function selfCare(a) {
  const tips = ['Rest, drink water and eat regular meals.'];
  if (['mild', 'strong'].includes(a.pain) || (a.where || []).length) tips.push('A warm water bottle on your tummy or back can ease cramps.');
  if ((a.mood || []).length) tips.push('Sleep, rest and talking to someone you trust can help with mood swings.');
  if (a.late && a.late !== 'no') tips.push('Note your period dates in the Tracker tab so a doctor can see your pattern.');
  return tips;
}

export function check(a) {
  const warning = a.warning || [];
  if (a.bleeding === 'veryheavy' || a.pain === 'severe' || warning.length) {
    return { level: 'urgent', title: 'Get help now', points: ['Tell an adult at home right away.', 'See a doctor or go to the nearest hospital today.'], selfCare: [] };
  }
  const points = [];
  if (a.late === 'over90') points.push('No period for 3 months or more.');
  else if (a.late === 'over7') points.push('Period late by 7 days or more.');
  if (a.bleeding === 'long') points.push('Bleeding for more than 7 days.');
  if (a.pain === 'strong') points.push('Pain that stops your daily activities.');
  if (a.discharge === 'clumpy') points.push('Thick, clumpy or itchy discharge.');
  if (a.discharge === 'coloured') points.push('Unusual discharge colour or smell.');
  if (points.length) return { level: 'ask', title: 'Please ask a doctor about these', points, selfCare: selfCare(a) };
  if (!Object.values(a).some((v) => v && v.length)) return { level: 'empty', title: 'Tick at least one answer', points: [], selfCare: [] };
  return { level: 'ok', title: 'Nothing you ticked is a warning sign', points: ['This is not a diagnosis. If you feel worried or things change, ask a doctor.'], selfCare: selfCare(a) };
}