import { AREA_CODE_LIST } from '../content/areacodes/data';
import { AREA_REGIONS } from '../content/areacodes/regions';
import { dayKey } from './dates';
import { withNote } from './notes';
import { emptyCourse, type CourseProgress, type LessonRecord, type ProgressRoot } from './progress';
import { emptyProgress, isDue, isWeak, priority, type ItemProgress, type Result } from './srs';
import { shuffle, type Rng } from './taskFactory';
import { taskKey } from './tasks';

/**
 * Kurs „Vorwahlen“ (USA, Kanada, Karibik): logic without React. Progress lives
 * in the normal progress document under the course id "areacodes" (items
 * "ac:<code>"), so SRS, XP, streak, notes and online sync work as everywhere.
 *
 * Merksprüche are the player's own notes. They are never part of the content:
 * a player brings them in through the import (see parseNoteImport) or writes
 * them on the learning card.
 */

export const AREA_COURSE_ID = 'areacodes';

/** Digit → letter for Merksprüche: 0 = O, 1 = A … 9 = N. */
export const DIGIT_LETTERS = 'OABCDESGHN';
export const codeLetters = (code: string) => Array.from(code, (d) => DIGIT_LETTERS[Number(d)] ?? d).join('');

export interface AreaCode {
  id: string;
  code: string;
  /** As on allareacodes.com: "Los Angeles, CA", "Alaska", "Nova Scotia/PE Island". */
  place: string;
}

export const AREA_CODES: AreaCode[] = AREA_CODE_LIST.map(([code, place]) => ({ id: `ac:${code}`, code, place }));
export const AREA_BY_ID = new Map(AREA_CODES.map((a) => [a.id, a]));
export const AREA_BY_CODE = new Map(AREA_CODES.map((a) => [a.code, a]));
export const areaId = (code: string) => `ac:${code}`;

const CODES_BY_PLACE = new Map<string, string[]>();
for (const a of AREA_CODES) CODES_BY_PLACE.set(a.place, [...(CODES_BY_PLACE.get(a.place) ?? []), a.code]);
/** All codes of a place, in order (Los Angeles: 213, 310, 323 …). */
export const codesOfPlace = (place: string) => CODES_BY_PLACE.get(place) ?? [];

// ---------------------------------------------------------------- map (USA and Canada)

/** Map regions of a code ("acr:212" …); empty for the Caribbean and US territories. */
export const regionsOf = (code: string): readonly string[] => AREA_REGIONS[code] ?? [];
export const hasMap = (code: string) => regionsOf(code).length > 0;
const CODES_BY_REGION = new Map<string, string[]>();
for (const a of AREA_CODES) for (const r of regionsOf(a.code)) CODES_BY_REGION.set(r, [...(CODES_BY_REGION.get(r) ?? []), a.code]);
/** Every code that serves a region (original code and overlays). */
export const codesOfRegion = (regionId: string) => CODES_BY_REGION.get(regionId) ?? [];
/** A code covers all of the given regions. */
const covers = (code: string, regions: readonly string[]) => regions.every((r) => regionsOf(code).includes(r));

// ---------------------------------------------------------------- lessons

export interface AreaLesson {
  id: string;
  number: number;
  ids: string[];
  from: string;
  to: string;
}

const LESSON_SIZE = 10;

/**
 * About ten codes per lesson in numerical order, never across a hundred
 * (2xx, 3xx …): each hundred is split into lessons of nearly equal size.
 * Ids name the hundred ("ac-4-2" = second lesson of the 4xx).
 */
function buildLessons(): AreaLesson[] {
  const out: AreaLesson[] = [];
  for (const digit of [...new Set(AREA_CODES.map((a) => a.code[0]))]) {
    const codes = AREA_CODES.filter((a) => a.code[0] === digit);
    const n = Math.max(1, Math.round(codes.length / LESSON_SIZE));
    let start = 0;
    for (let k = 0; k < n; k++) {
      const end = Math.round(((k + 1) * codes.length) / n);
      const c = codes.slice(start, end);
      start = end;
      out.push({ id: `ac-${digit}-${k + 1}`, number: out.length + 1, ids: c.map((a) => a.id), from: c[0].code, to: c[c.length - 1].code });
    }
  }
  return out;
}

export const AREA_LESSONS = buildLessons();
/**
 * A lesson counts as done once every code in it is learned (played in a lesson,
 * placed or imported as known). So a code added later (a new overlay) opens its
 * lesson again (only the new code gets a card there), and progress survives a
 * new cut of the lessons.
 */
export const areaLessonDone = (l: AreaLesson, cp: CourseProgress | undefined) => !!cp && l.ids.every((id) => (cp.items[id]?.box ?? 0) >= 1);
export const nextAreaLesson = (cp: CourseProgress | undefined) => AREA_LESSONS.find((l) => !areaLessonDone(l, cp));

type Items = Record<string, ItemProgress | undefined>;

/** Lessons by hundreds (2xx, 3xx …) for the learning path. */
export const AREA_BLOCKS: { digit: string; lessons: AreaLesson[] }[] = [...new Set(AREA_LESSONS.map((l) => l.from[0]))].map((digit) => ({
  digit,
  lessons: AREA_LESSONS.filter((l) => l.from[0] === digit),
}));

/** Codes answered wrong most often (first answers per session, as counted by SRS), at most `limit`. */
export function mostWrongAreas(items: Items, limit = 12): { id: string; wrong: number; seen: number }[] {
  return AREA_CODES.map((a) => ({ id: a.id, wrong: items[a.id]?.wrong ?? 0, seen: items[a.id]?.seen ?? 0, last: items[a.id]?.last ?? 0 }))
    .filter((x) => x.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.wrong / Math.max(1, b.seen) - a.wrong / Math.max(1, a.seen) || b.last - a.last)
    .slice(0, limit)
    .map(({ id, wrong, seen }) => ({ id, wrong, seen }));
}

export const ROUND_SIZES = ['20', '50', 'all'] as const;
export type RoundSize = (typeof ROUND_SIZES)[number];
/** Number of tasks in a round: 20, 50 or all `available` codes (due, learned or all; at least 20 when none). */
export const roundCount = (size: string | null, available: number) => (size === 'all' ? (available > 0 ? available : 20) : size === '50' ? 50 : 20);

/** Which codes a practice round draws from: due ones first among the learned, only learned, or all codes. */
export const PRACTICE_POOLS = ['learned', 'all'] as const;
export type PracticePool = (typeof PRACTICE_POOLS)[number] | 'due';

/** Codes known reliably (box ≥ 3), started (box ≥ 1) and due today. */
export const areaKnown = (items: Items) => AREA_CODES.filter((a) => (items[a.id]?.box ?? 0) >= 3).length;
export const areaStarted = (items: Items) => AREA_CODES.filter((a) => (items[a.id]?.box ?? 0) >= 1).length;
export const areaDue = (items: Items, today = dayKey()) => AREA_CODES.filter((a) => isDue(items[a.id], today)).length;

// ---------------------------------------------------------------- answers

const US_CA: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky',
  LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
  MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico', GU: 'Guam',
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', ON: 'Ontario', QC: 'Quebec', SK: 'Saskatchewan',
};
const ABBR_OF = new Map(Object.entries(US_CA).map(([abbr, name]) => [name, abbr]));

/** Further accepted names for places without a state part. */
const PLACE_ALIASES: Record<string, string[]> = {
  'District of Columbia': ['DC', 'Washington DC'],
  'Newfoundland/Labrador': ['Newfoundland', 'Labrador', 'Newfoundland and Labrador', 'NL'],
  'Nova Scotia/PE Island': ['Nova Scotia', 'Prince Edward Island', 'PE Island', 'PEI', 'NS', 'Nova Scotia and Prince Edward Island'],
  'Northern Canada': ['Canadian Territories', 'Yukon', 'Northwest Territories', 'Nunavut'],
  'Virgin Islands': ['US Virgin Islands', 'USVI'],
  'Antigua & Barbuda': ['Antigua'],
  'St. Kitts & Nevis': ['St Kitts', 'Saint Kitts and Nevis'],
  'St. Vincent & Grenadines': ['St Vincent', 'Saint Vincent and the Grenadines'],
  'Trinidad & Tobago': ['Trinidad'],
  'Turks & Caicos Islands': ['Turks and Caicos'],
  'Cayman Islands': ['Cayman'],
  'Northern Mariana Islands': ['Northern Marianas', 'Saipan'],
};
const CITY_ALIASES: Record<string, string[]> = { 'Lexington-Fayette': ['Lexington'] };

/** Lower case without accents and punctuation; "&" = "and", "Saint" = "St", "the" dropped. */
export function normPlace(s: string): string {
  return ` ${s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ')} `
    .replace(/ saint /g, ' st ')
    .replace(/ the /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const splitPlace = (place: string) => {
  const m = /^(.*), ([A-Z]{2})$/.exec(place);
  return m ? { city: m[1], state: m[2] } : null;
};

/** State or province of a place ("CA"; places without a state part stand for themselves, e.g. "Alaska"). */
export const stateOfPlace = (place: string) => splitPlace(place)?.state ?? place;

const CITY_STATES = new Map<string, Set<string>>();
for (const a of AREA_CODES) {
  const p = splitPlace(a.place);
  if (!p) continue;
  for (const c of [p.city, ...(CITY_ALIASES[p.city] ?? [])]) {
    const k = normPlace(c);
    CITY_STATES.set(k, new Set([...(CITY_STATES.get(k) ?? []), a.place]));
  }
}
/** City names used in more than one state (Portland, Springfield …): the state must be typed. */
const isAmbiguousCity = (normed: string) => (CITY_STATES.get(normed)?.size ?? 0) > 1;

/** Every accepted (normalised) answer for a place. */
export function placeForms(place: string): string[] {
  const out = new Set([normPlace(place)]);
  const p = splitPlace(place);
  if (p) {
    const states = [p.state, US_CA[p.state]].filter(Boolean);
    for (const city of [p.city, ...(CITY_ALIASES[p.city] ?? [])]) {
      for (const st of states) out.add(normPlace(`${city} ${st}`));
      if (!isAmbiguousCity(normPlace(city))) out.add(normPlace(city));
    }
  } else {
    for (const a of PLACE_ALIASES[place] ?? []) out.add(normPlace(a));
    const abbr = ABBR_OF.get(place);
    if (abbr) out.add(normPlace(abbr));
  }
  return [...out];
}

const PLACE_OF_FORM = new Map<string, string>();
for (const place of CODES_BY_PLACE.keys()) for (const f of placeForms(place)) PLACE_OF_FORM.set(f, place);

/** The place a typed answer names, if any. */
export const placeOfAnswer = (input: string) => PLACE_OF_FORM.get(normPlace(input));

export type AreaCheck =
  /** `typo`: a small spelling mistake in a place name, still counted as right (the spelling is shown). */
  | { verdict: 'right'; typo?: boolean }
  /** A city name that exists in several states: asked again with the state, not graded. */
  | { verdict: 'ambiguous'; city: string }
  /** Map: another area of the right state (or part of the marked area): a hint and another try, not graded. */
  | { verdict: 'near'; other: { code: string; place: string }; part?: boolean }
  | { verdict: 'wrong'; /** What the typed answer is instead (another place or code). */ other?: { code: string; place: string } };

/** "Which place has this code?" – exact after normalisation; the state may be left out where the city is unique. */
export function checkPlace(target: AreaCode, input: string): AreaCheck {
  const n = normPlace(input);
  if (!n) return { verdict: 'wrong' };
  if (placeForms(target.place).includes(n)) return { verdict: 'right' };
  const p = splitPlace(target.place);
  if (p && isAmbiguousCity(n) && [p.city, ...(CITY_ALIASES[p.city] ?? [])].some((c) => normPlace(c) === n)) return { verdict: 'ambiguous', city: p.city };
  const other = PLACE_OF_FORM.get(n);
  if (!other) {
    const fuzzy = fuzzyPlace(target, n);
    if (fuzzy === 'right') return { verdict: 'right', typo: true };
    if (fuzzy === 'ambiguous' && p) return { verdict: 'ambiguous', city: p.city };
  }
  return { verdict: 'wrong', ...(other ? { other: { code: codesOfPlace(other)[0], place: other } } : {}) };
}

// ---------------------------------------------------------------- spelling tolerance (place names only)

/** Edit distance with swapped neighbours as one step (optimal string alignment); stops above `max`. */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** Allowed mistakes in a name: none up to 3 letters, one from 4, two from 9 letters (spaces not counted). */
const tolerance = (name: string) => {
  const len = name.replace(/ /g, '').length;
  return len >= 9 ? 2 : len >= 4 ? 1 : 0;
};

const STATE_ABBR = new Map(Object.keys(US_CA).map((a) => [a.toLowerCase(), a]));
const STATE_FULL = new Map(Object.entries(US_CA).map(([a, name]) => [normPlace(name), a]));

/** A state written out with a small mistake, if exactly one state is that close. */
function fuzzyState(text: string): string | undefined {
  if (text.length < 5) return undefined;
  const hits = [...STATE_FULL].map(([name, abbr]) => ({ abbr, d: editDistance(text, name, 2) })).filter((h) => h.d <= tolerance(text));
  const best = Math.min(...hits.map((h) => h.d));
  const top = hits.filter((h) => h.d === best);
  return top.length === 1 ? top[0].abbr : undefined;
}

/** "City ST", "City State", "City" → city part and state (abbreviations exact, written-out names with tolerance). */
function splitAnswer(n: string): { city: string; state?: string } {
  const words = n.split(' ');
  for (let k = Math.min(3, words.length - 1); k >= 1; k--) {
    const tail = words.slice(-k).join(' ');
    const city = words.slice(0, -k).join(' ');
    const state = (k === 1 ? STATE_ABBR.get(tail) : undefined) ?? STATE_FULL.get(tail) ?? fuzzyState(tail);
    if (state) return { city, state };
  }
  return { city: n };
}

/** Every city name of the course (with aliases), for the "no other place is as close" check. */
const CITY_LIST: { norm: string; place: string; state: string }[] = [];
for (const place of CODES_BY_PLACE.keys()) {
  const p = splitPlace(place);
  if (p) for (const c of [p.city, ...(CITY_ALIASES[p.city] ?? [])]) CITY_LIST.push({ norm: normPlace(c), place, state: p.state });
}

/**
 * Small spelling mistakes in the place name count, if the answer is clearly
 * the asked place: the state (if typed) must be right – abbreviations exactly –
 * and no other place of the course may be as close (Columbia ≠ Columbus).
 */
function fuzzyPlace(target: AreaCode, n: string): 'right' | 'ambiguous' | null {
  const p = splitPlace(target.place);
  if (!p) {
    // places without a state part (Alaska, Nova Scotia/PE Island …): the whole name, short forms exact
    const forms = placeForms(target.place).filter((f) => tolerance(f) > 0);
    const d = Math.min(...forms.map((f) => editDistance(n, f, 2)));
    if (!forms.some((f) => editDistance(n, f, 2) === d && d <= tolerance(f))) return null;
    for (const [form, place] of PLACE_OF_FORM) if (place !== target.place && tolerance(form) > 0 && editDistance(n, form, 2) <= d) return null;
    return 'right';
  }
  const { city, state } = splitAnswer(n);
  if (!city || (state && state !== p.state)) return null;
  const names = [p.city, ...(CITY_ALIASES[p.city] ?? [])].map(normPlace);
  const d = Math.min(...names.map((c) => editDistance(city, c, 2)));
  if (!names.some((c) => editDistance(city, c, 2) === d && d <= tolerance(c))) return null;
  for (const o of CITY_LIST) {
    if (o.place === target.place || names.includes(o.norm) || (state && o.state !== state)) continue;
    if (editDistance(city, o.norm, 2) <= d) return null;
  }
  if (!state && names.some((c) => isAmbiguousCity(c))) return 'ambiguous';
  return 'right';
}

/** "Which code does this place have?" – every code of the place counts (overlays). */
export function checkCode(target: AreaCode, input: string): AreaCheck {
  const code = input.replace(/\D/g, '');
  if (codesOfPlace(target.place).includes(code)) return { verdict: 'right' };
  const other = AREA_BY_CODE.get(code);
  return { verdict: 'wrong', ...(other ? { other: { code, place: other.place } } : {}) };
}

/** "Where is this code?" – a click on any region of the code is right; another area of the same state gets a hint. */
export function checkPick(target: AreaCode, regionId: string): AreaCheck {
  if (regionsOf(target.code).includes(regionId)) return { verdict: 'right' };
  const code = codesOfRegion(regionId)[0];
  if (!code) return { verdict: 'wrong' };
  const other = { code: regionId.slice(4), place: AREA_BY_CODE.get(code)!.place };
  if (stateOfPlace(other.place) === stateOfPlace(target.place)) return { verdict: 'near', other };
  return { verdict: 'wrong', other };
}

/**
 * "Which code is marked?" – every code that serves the whole marked area is
 * right; a code of the same state, or one that serves only part of the area,
 * gets a hint.
 */
export function checkMarked(target: AreaCode, input: string): AreaCheck {
  const code = input.replace(/\D/g, '');
  const marked = regionsOf(target.code);
  if (AREA_BY_CODE.has(code) && covers(code, marked)) return { verdict: 'right' };
  const o = AREA_BY_CODE.get(code);
  if (!o) return { verdict: 'wrong' };
  const other = { code, place: o.place };
  if (regionsOf(code).some((r) => marked.includes(r))) return { verdict: 'near', other, part: true };
  if (hasMap(code) && stateOfPlace(o.place) === stateOfPlace(target.place)) return { verdict: 'near', other };
  return { verdict: 'wrong', other };
}

// ---------------------------------------------------------------- tasks

export type AreaTask =
  | { key: string; kind: 'intro'; itemId: string }
  /** Code shown, type the place. */
  | { key: string; kind: 'toPlace'; itemId: string }
  /** Place shown, type a code. */
  | { key: string; kind: 'toCode'; itemId: string }
  /** Code shown, click its area on the map. */
  | { key: string; kind: 'onMap'; itemId: string }
  /** Area marked on the map, type a code. */
  | { key: string; kind: 'fromMap'; itemId: string };

export type GradedAreaTask = Exclude<AreaTask, { kind: 'intro' }>;

const toPlace = (itemId: string): GradedAreaTask => ({ key: taskKey('acp'), kind: 'toPlace', itemId });
const toCode = (itemId: string): GradedAreaTask => ({ key: taskKey('acc'), kind: 'toCode', itemId });
const onMap = (itemId: string): GradedAreaTask => ({ key: taskKey('acm'), kind: 'onMap', itemId });
const fromMap = (itemId: string): GradedAreaTask => ({ key: taskKey('acf'), kind: 'fromMap', itemId });
const MAKE = { toPlace, toCode, onMap, fromMap };
const codeOf = (id: string) => AREA_BY_ID.get(id)!.code;

/** The same question again (new key), for re-asking after a mistake. */
export const retaskArea = (t: GradedAreaTask): GradedAreaTask => MAKE[t.kind](t.itemId);

/** Country of a code: USA, Canada, or another place of the plan (Caribbean, US territories). */
const CANADA = new Set(['AB', 'BC', 'MB', 'NB', 'ON', 'QC', 'SK', 'Manitoba', 'New Brunswick', 'Saskatchewan', 'Newfoundland/Labrador', 'Nova Scotia/PE Island', 'Northern Canada']);
export type Country = 'us' | 'ca' | 'other';
export const countryOf = (code: string): Country => {
  const a = AREA_BY_CODE.get(code);
  if (!a || !hasMap(code)) return 'other';
  return CANADA.has(stateOfPlace(a.place)) ? 'ca' : 'us';
};
/** Which codes a round draws from: all, only the USA or only Canada. */
export const LANDS = ['all', 'us', 'ca'] as const;
export type Land = (typeof LANDS)[number];
export const inLand = (code: string, land: Land) => land === 'all' || countryOf(code) === land;

/** Which tasks a practice round uses: typing and map mixed, only typing, only the map. */
export const TASK_MODES = ['mixed', 'type', 'map'] as const;
export type TaskMode = (typeof TASK_MODES)[number];
/** Direction of the questions: both, code → place (typed or on the map), place/area → code. */
export const DIRECTIONS = ['both', 'toPlace', 'toCode'] as const;
export type Direction = (typeof DIRECTIONS)[number];
const FORWARD = new Set<GradedAreaTask['kind']>(['toPlace', 'onMap']);
const inDirection = (k: GradedAreaTask['kind'], dir: Direction) => dir === 'both' || (dir === 'toPlace') === FORWARD.has(k);

const kindsFor = (id: string, mode: TaskMode, dir: Direction = 'both'): GradedAreaTask['kind'][] => {
  const map = hasMap(codeOf(id));
  const kinds: GradedAreaTask['kind'][] = mode === 'type' || !map ? ['toPlace', 'toCode'] : mode === 'map' ? ['onMap', 'fromMap'] : ['toPlace', 'toCode', 'onMap', 'fromMap'];
  return kinds.filter((k) => inDirection(k, dir));
};

/**
 * A lesson: every code gets its card (unless seen before) and one "code → place"
 * at once; then a mixed block with both directions per code and, for USA and
 * Canada, "where is it on the map?".
 */
export function buildAreaLesson(lesson: AreaLesson, items: Items, rng: Rng, dir: Direction = 'both'): AreaTask[] {
  const head: AreaTask[] = [];
  const first = dir === 'toCode' ? toCode : toPlace;
  for (const id of lesson.ids) {
    if ((items[id]?.box ?? 0) === 0 && items[id]?.intro == null) head.push({ key: taskKey('aci'), kind: 'intro', itemId: id });
    head.push(first(id));
  }
  // block: both directions typed and "where is it?" on the map; one direction: typed and its map task
  const block = (id: string): GradedAreaTask[] => {
    const map = hasMap(codeOf(id));
    if (dir === 'toPlace') return [toPlace(id), ...(map ? [onMap(id)] : [])];
    if (dir === 'toCode') return [toCode(id), ...(map ? [fromMap(id)] : [])];
    return [toPlace(id), toCode(id), ...(map ? [onMap(id)] : [])];
  };
  return [...head, ...spread(shuffle(lesson.ids.flatMap(block), rng))];
}

/** Avoids the same code twice in a row where possible. */
function spread<T extends { itemId: string }>(tasks: T[]): T[] {
  const out = [...tasks];
  for (let i = 1; i < out.length; i++) {
    if (out[i].itemId !== out[i - 1].itemId) continue;
    const j = out.findIndex((t, k) => k > i && t.itemId !== out[i - 1].itemId);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const learnedAreaIds = (items: Items) => AREA_CODES.filter((a) => (items[a.id]?.box ?? 0) >= 1).map((a) => a.id);

/**
 * Practice: learned codes by SRS priority (due and weak first), each once,
 * in a random direction. `only` limits it to these codes (e.g. the mistakes);
 * `everything` takes all codes, also those never learned (due ones still first);
 * `land` limits the round to the USA or Canada.
 */
export function buildAreaPractice(
  items: Items,
  count: number,
  rng: Rng,
  today = dayKey(),
  only?: string[],
  everything = false,
  mode: TaskMode = 'mixed',
  land: Land = 'all',
  dir: Direction = 'both',
): GradedAreaTask[] {
  const base = only?.length ? only.filter((id) => AREA_BY_ID.has(id)) : everything ? AREA_CODES.map((a) => a.id) : learnedAreaIds(items);
  // "only the map": codes without a map (Caribbean) stay out
  const pool = base.filter((id) => (mode !== 'map' || hasMap(codeOf(id))) && (only?.length || inLand(codeOf(id), land)));
  if (!pool.length) return [];
  const score = (id: string) => priority(items[id], today, isWeak(items[id]), rng()) + (isDue(items[id], today) ? 1 : 0);
  const ranked = [...pool].sort((a, b) => score(b) - score(a));
  const chosen: string[] = [];
  while (chosen.length < count) chosen.push(...ranked.slice(0, Math.min(ranked.length, count - chosen.length)));
  return spread(
    shuffle(chosen, rng).map((id) => {
      const kinds = kindsFor(id, mode, dir);
      return MAKE[kinds[Math.floor(rng() * kinds.length)]](id);
    }),
  );
}

// ---------------------------------------------------------------- session engine

export interface AreaAnswer {
  /** The code the answer counts for: the asked one, or the overlay code typed for its place. */
  itemId: string;
  askedId: string;
  result: Result;
  /** Typed text, or the region clicked on the map. */
  input: string;
  check: AreaCheck;
}

export interface AreaSessionState {
  tasks: AreaTask[];
  index: number;
  phase: 'answer' | 'feedback' | 'done';
  answers: AreaAnswer[];
  /** First graded result per code in this session. */
  first: Record<string, Result>;
  reasked: string[];
  /** City name that needs its state (shown under the input, not graded). */
  ambiguous: string | null;
  /** Map: last try was another area of the right state (hint, not graded); `region` = the clicked area. */
  near: { code: string; place: string; part?: boolean; region?: string } | null;
  plannedGraded: number;
}

export function startAreaSession(tasks: AreaTask[]): AreaSessionState {
  return { tasks, index: 0, phase: tasks.length ? 'answer' : 'done', answers: [], first: {}, reasked: [], ambiguous: null, near: null, plannedGraded: tasks.filter((t) => t.kind !== 'intro').length };
}

/**
 * Grades the answer (typed text, or the region id clicked on the map). A wrong
 * answer comes back once, three tasks later. "Place → code" and "marked area
 * → code": another code of the same place or area is right and counts for
 * that code (if it was met already, `met`), not for the asked one.
 */
export function answerArea(s: AreaSessionState, input: string, met: (id: string) => boolean = () => true): AreaSessionState {
  const task = s.tasks[s.index];
  if (!task || task.kind === 'intro' || s.phase !== 'answer' || !input.trim()) return s;
  const target = AREA_BY_ID.get(task.itemId)!;
  const check =
    task.kind === 'toPlace' ? checkPlace(target, input) : task.kind === 'toCode' ? checkCode(target, input) : task.kind === 'onMap' ? checkPick(target, input) : checkMarked(target, input);
  if (check.verdict === 'ambiguous') return { ...s, ambiguous: check.city, near: null };
  if (check.verdict === 'near') return { ...s, ambiguous: null, near: { ...check.other, part: check.part, region: task.kind === 'onMap' ? input : undefined } };
  const result: Result = check.verdict === 'right' ? 'C' : 'W';
  const typed = areaId(input.replace(/\D/g, ''));
  const typesCode = task.kind === 'toCode' || task.kind === 'fromMap';
  const itemId = typesCode && result === 'C' && typed !== task.itemId && met(typed) ? typed : task.itemId;
  const next: AreaSessionState = {
    ...s,
    phase: 'feedback',
    ambiguous: null,
    near: null,
    answers: [...s.answers, { itemId, askedId: task.itemId, result, input, check }],
    first: s.first[itemId] ? s.first : { ...s.first, [itemId]: result },
  };
  if (result === 'W' && !s.reasked.includes(`${task.kind}:${task.itemId}`)) {
    const tasks = [...s.tasks];
    tasks.splice(Math.min(s.index + 4, tasks.length), 0, retaskArea(task));
    next.tasks = tasks;
    next.reasked = [...s.reasked, `${task.kind}:${task.itemId}`];
  }
  return next;
}

export function nextArea(s: AreaSessionState): AreaSessionState {
  const index = s.index + 1;
  return { ...s, index, phase: index >= s.tasks.length ? 'done' : 'answer', ambiguous: null, near: null };
}

export function areaScore(s: AreaSessionState): { correct: number; total: number } {
  return { correct: s.answers.filter((a) => a.result === 'C').length, total: s.answers.length };
}

/** New codes of a lesson that were never answered wrong count as solid (box 2). */
export function solidNewAreas(s: AreaSessionState, ids: string[]): { itemId: string; solid: boolean }[] {
  return ids
    .filter((id) => s.answers.some((a) => a.itemId === id))
    .map((id) => ({ itemId: id, solid: !s.answers.some((a) => a.itemId === id && a.result === 'W') }));
}

// ---------------------------------------------------------------- import

export interface NoteImportRow {
  code: string;
  note: string;
  known: boolean;
}

export interface NoteImport {
  rows: NoteImportRow[];
  /** Codes in the file that are not in the course. */
  unknown: string[];
}

/** One CSV line with the given delimiter; "…" quotes with "" inside. */
function splitLine(line: string, delim: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"' && cur.trim() === '') {
      quoted = true;
      cur = '';
    } else if (ch === delim) {
      cells.push(cur);
      cur = '';
    } else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

const YES = new Set(['x', '1', 'ja', 'yes', 'true', 'bekannt', 'known', 'wahr']);

/**
 * Reads a table "Vorwahl;Merkspruch[;bekannt]" (semicolon, tab or comma;
 * Excel CSV and copied cells both work). A header line and empty lines are
 * skipped; the last line for a code wins.
 */
export function parseNoteImport(text: string): NoteImport {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).filter((l) => l.trim());
  const byCode = new Map<string, NoteImportRow>();
  const unknown = new Set<string>();
  for (const line of lines) {
    const delim = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const [rawCode = '', note = '', known = ''] = splitLine(line, delim);
    const code = rawCode.replace(/\D/g, '');
    if (!/^\d{3}$/.test(code)) continue;
    if (!AREA_BY_CODE.has(code)) {
      unknown.add(code);
      continue;
    }
    byCode.set(code, { code, note: note.trim(), known: YES.has(known.trim().toLowerCase()) });
  }
  return { rows: [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code)), unknown: [...unknown].sort() };
}

/** Makes an import file of the player's own notes (for backing up or moving them). */
export function exportNotesCsv(root: ProgressRoot): string {
  const cp = root.courses[AREA_COURSE_ID];
  const q = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = ['Vorwahl;Merkspruch;bekannt'];
  for (const a of AREA_CODES) {
    const note = cp?.notes?.[a.id]?.t ?? '';
    const known = (cp?.items[a.id]?.box ?? 0) >= 1;
    if (note || known) lines.push(`${a.code};${q(note)};${known ? 'x' : ''}`);
  }
  return lines.join('\r\n') + '\r\n';
}

export interface ImportSummary {
  notes: number;
  /** Own notes that are replaced by a different text. */
  replaced: number;
  known: number;
}

export function summarizeImport(root: ProgressRoot, imp: NoteImport): ImportSummary {
  const cp = root.courses[AREA_COURSE_ID];
  let notes = 0;
  let replaced = 0;
  let known = 0;
  for (const r of imp.rows) {
    const id = areaId(r.code);
    const old = cp?.notes?.[id]?.t ?? '';
    if (r.note && r.note !== old) {
      notes++;
      if (old) replaced++;
    }
    if (r.known && willMarkKnown(cp?.items[id])) known++;
  }
  return { notes, replaced, known };
}

/** A code marked "bekannt" becomes familiar (box 3) and due today; a code already at box 3 or higher stays as it is. */
const willMarkKnown = (p: ItemProgress | undefined) => (p?.box ?? 0) < 3;

function markKnown(p: ItemProgress | undefined, today: string, now: number): ItemProgress {
  const n = p ? { ...p } : emptyProgress();
  if (n.box >= 3) return n;
  if (n.intro === null) n.intro = now;
  n.box = 3;
  n.due = today;
  return n;
}

/**
 * Applies an import: notes are set (empty cells leave a note alone), codes
 * marked "bekannt" become familiar and due today, and lessons whose codes
 * are then all known count as placed. Nothing is lowered.
 */
export function applyNoteImport(root: ProgressRoot, imp: NoteImport, now = Date.now()): ProgressRoot {
  const today = dayKey(new Date(now));
  const c = root.courses[AREA_COURSE_ID] ?? emptyCourse(now);
  let notes = c.notes;
  const items = { ...c.items };
  for (const r of imp.rows) {
    const id = areaId(r.code);
    if (r.note && r.note !== (notes?.[id]?.t ?? '')) notes = withNote(notes, id, r.note, now);
    if (r.known) items[id] = markKnown(items[id], today, now);
  }
  const lessons: Record<string, LessonRecord> = { ...c.lessons };
  for (const l of AREA_LESSONS) {
    if (!lessons[l.id] && l.ids.every((id) => (items[id]?.box ?? 0) >= 3)) lessons[l.id] = { completedAt: now, times: 0, bestCorrect: 0, bestTotal: 0, placed: true };
  }
  return { ...root, updatedAt: now, courses: { ...root.courses, [AREA_COURSE_ID]: { ...c, items, lessons, ...(notes ? { notes } : {}) } } };
}
