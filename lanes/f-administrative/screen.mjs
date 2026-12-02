import reference from './reference.json' with {type: 'json'};

const freeze = value => {
  if (value && typeof value === 'object') {
    for (const member of Object.values(value)) freeze(member);
    Object.freeze(value);
  }
  return value;
};
export const dataset = freeze(reference);
const topics = new Map(dataset.topics.map(t => [t.id, t]));
const referrals = new Set(dataset.referrals.map(r => r.id));
const plain = value => value !== null && typeof value === 'object'
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const unset = value => value === undefined || value === null || value === '';
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const evidenceStates = new Set(['reported-present', 'unknown', 'different-record', 'conflicting']);
const scopeKeys = new Set(['topicId', 'date', 'jurisdiction', 'scope', 'facts']);

export function screenAdministrative(input) {
  const x = plain(input) ? input : {};
  const topic = topics.get(x.topicId);
  const missing = [];
  const outside = [];
  const require = (key, expected) => {
    if (unset(x[key])) missing.push(key);
    else if (x[key] !== expected) outside.push(key);
  };
  const result = (status, checks = []) => ({status, topicId: topic?.id ?? null, missing, outside, checks});
  // Authority referrals are deliberately not executable topics.
  if (referrals.has(x.topicId)) return result('specialist-only');
  if (unset(x.topicId)) missing.push('topicId');
  else if (!topic) outside.push('topicId');
  require('jurisdiction', 'US');
  require('scope', 'hypothetical-ordinary-nonhazardous-device');
  if (unset(x.date)) missing.push('date');
  else if (!validDate(x.date) || (topic && x.date !== topic.asOf)) outside.push('date');
  if (Object.keys(x).some(k => !scopeKeys.has(k))) outside.push('unsupportedInput');
  const facts = plain(x.facts) ? x.facts : {};
  const keys = new Set(topic?.checks.map(check => check.id) ?? []);
  if ((!unset(x.facts) && !plain(x.facts)) || Object.keys(facts).some(k =>
    !keys.has(k) || (!unset(facts[k]) && !evidenceStates.has(facts[k])))) outside.push('unsupportedInput');
  if (!topic || missing.length || outside.length) return result('not-assessed');
  const checks = topic.checks.map(({id}) => ({
    id, state: Object.hasOwn(facts, id) && !unset(facts[id]) ? facts[id] : 'unknown',
  }));
  if (checks.some(c => c.state === 'conflicting')) return result('evidence-conflict', checks);
  if (checks.some(c => c.state !== 'reported-present')) return result('evidence-incomplete', checks);
  return result('reported-complete-for-review', checks);
}
