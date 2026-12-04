import { describe, expect, it } from 'vitest';
import areaMap from '../content/areacodes/map.json';
import areaCities from '../content/areacodes/cities.json';
import { migrate } from '../store/persistence';
import {
  answerArea,
  applyNoteImport,
  AREA_BY_CODE,
  AREA_CODES,
  AREA_COURSE_ID,
  AREA_LESSONS,
  buildAreaLesson,
  AREA_BLOCKS,
  buildAreaPractice,
  mostWrongAreas,
  nextArea,
  roundCount,
  nextAreaLesson,
  checkCode,
  checkMarked,
  checkPick,
  countryOf,
  codesOfRegion,
  hasMap,
  regionsOf,
  checkPlace,
  codeLetters,
  codesOfPlace,
  exportNotesCsv,
  parseNoteImport,
  placeForms,
  startAreaSession,
  summarizeImport,
} from './areaCodes';
import { noteOf } from './notes';
import { emptyRoot } from './progress';
import { seededRng } from './taskFactory';

const ac = (code: string) => AREA_BY_CODE.get(code)!;

describe('Vorwahlen: Inhalt', () => {
  it('has every code once, three digits, no toll-free or N11 codes', () => {
    const codes = AREA_CODES.map((a) => a.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(450);
    for (const c of codes) {
      expect(c).toMatch(/^[2-9]\d\d$/);
      expect(c.slice(1)).not.toBe('11');
      expect(['800', '833', '844', '855', '866', '877', '888']).not.toContain(c);
    }
  });

  it('lessons cover every code once, in order, about ten each, never across a hundred', () => {
    const ids = AREA_LESSONS.flatMap((l) => l.ids);
    expect(ids).toEqual(AREA_CODES.map((a) => a.id));
    for (const l of AREA_LESSONS) {
      expect(l.ids.length).toBeGreaterThanOrEqual(7);
      expect(l.ids.length).toBeLessThanOrEqual(13);
      expect(l.from[0]).toBe(l.to[0]);
      expect(l.id).toBe(`ac-${l.from[0]}-${AREA_LESSONS.filter((x) => x.from[0] === l.from[0]).indexOf(l) + 1}`);
    }
    expect(AREA_LESSONS.map((l) => l.number)).toEqual(AREA_LESSONS.map((_, i) => i + 1));
    expect(AREA_LESSONS[0].from).toBe('201');
  });

  it('no accepted answer names two places', () => {
    const seen = new Map<string, string>();
    for (const place of new Set(AREA_CODES.map((a) => a.place))) {
      for (const f of placeForms(place)) {
        expect(seen.get(f) ?? place, `"${f}"`).toBe(place);
        seen.set(f, place);
      }
    }
  });

  it('digit letters: 0 = O, 1 = A … 9 = N', () => {
    expect(codeLetters('201')).toBe('BOA');
    expect(codeLetters('789')).toBe('GHN');
    expect(codeLetters('456')).toBe('DES');
  });
});

describe('Vorwahlen: Antworten', () => {
  it('the place as written, with the state spelled out, or without the state where the city is unique', () => {
    for (const a of ['Los Angeles, CA', 'los angeles ca', 'Los Angeles, California', 'Los Angeles']) expect(checkPlace(ac('213'), a).verdict).toBe('right');
    expect(checkPlace(ac('636'), 'OFallon MO').verdict).toBe('right');
    expect(checkPlace(ac('784'), 'Saint Vincent and the Grenadines').verdict).toBe('right');
    expect(checkPlace(ac('902'), 'Nova Scotia').verdict).toBe('right');
    expect(checkPlace(ac('202'), 'Washington DC').verdict).toBe('right');
    expect(checkPlace(ac('907'), 'AK').verdict).toBe('right');
  });

  it('a city name used in several states asks for the state instead of counting as wrong', () => {
    expect(checkPlace(ac('503'), 'Portland')).toEqual({ verdict: 'ambiguous', city: 'Portland' });
    expect(checkPlace(ac('503'), 'Portland OR').verdict).toBe('right');
    expect(checkPlace(ac('503'), 'Portland, ME').verdict).toBe('wrong');
  });

  it('a wrong place says what it is instead; a typo stays a mistake', () => {
    const r = checkPlace(ac('213'), 'Chicago');
    expect(r.verdict).toBe('wrong');
    expect(r.verdict === 'wrong' && r.other?.place).toBe('Chicago, IL');
    expect(checkPlace(ac('213'), 'Las Vegas').verdict).toBe('wrong');
  });

  it('small spelling mistakes in a place name count (shown), the state must be right', () => {
    const v = (code: string, input: string) => checkPlace(ac(code), input);
    expect(v('363', 'Hemstead, NY')).toEqual({ verdict: 'right', typo: true });
    expect(v('363', 'Hempstaed')).toEqual({ verdict: 'right', typo: true });
    expect(v('363', 'Hempstead, New Yrok')).toEqual({ verdict: 'right', typo: true });
    expect(v('363', 'Hemstead, NJ').verdict).toBe('wrong');
    expect(v('213', 'Los Angelas').verdict).toBe('right');
    expect(v('213', 'Los Angelas, CA')).toEqual({ verdict: 'right', typo: true });
    expect(v('313', 'Detroit, MS').verdict).toBe('wrong');
    expect(v('614', 'Columbia').verdict).toBe('wrong');
    expect(v('503', 'Portlnd')).toEqual({ verdict: 'ambiguous', city: 'Portland' });
    expect(v('503', 'Portlnd OR')).toEqual({ verdict: 'right', typo: true });
    expect(v('907', 'Alsaka')).toEqual({ verdict: 'right', typo: true });
    expect(v('907', 'AL').verdict).toBe('wrong');
    expect(v('213', 'Los').verdict).toBe('wrong');
    expect(v('212', 'New York, NY').verdict).toBe('right');
  });

  it('every code of a place counts (overlays)', () => {
    expect(codesOfPlace('Los Angeles, CA').length).toBeGreaterThan(3);
    for (const c of codesOfPlace('Los Angeles, CA')) expect(checkCode(ac('213'), c).verdict).toBe('right');
    expect(checkCode(ac('601'), '769').verdict).toBe('right');
    expect(checkCode(ac('662'), '471').verdict).toBe('right');
    expect(checkCode(ac('718'), '465').verdict).toBe('right');
    const w = checkCode(ac('213'), '312');
    expect(w.verdict === 'wrong' && w.other?.place).toBe('Chicago, IL');
  });
});

describe('Vorwahlen: Sitzung', () => {
  it('a lesson introduces new codes and asks both directions', () => {
    const tasks = buildAreaLesson(AREA_LESSONS[0], {}, seededRng(1));
    expect(tasks.filter((t) => t.kind === 'intro')).toHaveLength(AREA_LESSONS[0].ids.length);
    expect(tasks.some((t) => t.kind === 'toCode')).toBe(true);
  });

  it('ambiguous answers are not graded; wrong ones come back once', () => {
    const id = 'ac:503';
    let s = startAreaSession([
      { key: 'a', kind: 'toPlace', itemId: id },
      { key: 'b', kind: 'toCode', itemId: 'ac:201' },
    ]);
    s = answerArea(s, 'Portland');
    expect(s.phase).toBe('answer');
    expect(s.ambiguous).toBe('Portland');
    s = answerArea(s, 'Portland, ME');
    expect(s.phase).toBe('feedback');
    expect(s.answers[0].result).toBe('W');
    expect(s.tasks.filter((t) => t.itemId === id)).toHaveLength(2);
  });

  it('"place → code": another code of the place counts for that code, if it was met', () => {
    const start = () => startAreaSession([{ key: 'a', kind: 'toCode', itemId: 'ac:917' }]);
    const s = answerArea(start(), '212');
    expect(s.answers[0]).toMatchObject({ itemId: 'ac:212', askedId: 'ac:917', result: 'C' });
    expect(s.first).toEqual({ 'ac:212': 'C' });
    expect(answerArea(start(), '212', () => false).answers[0].itemId).toBe('ac:917');
    expect(answerArea(start(), '312').answers[0]).toMatchObject({ itemId: 'ac:917', result: 'W' });
  });

  it('round size: 20, 50 or every due code', () => {
    expect(roundCount('20', 170)).toBe(20);
    expect(roundCount('50', 170)).toBe(50);
    expect(roundCount('all', 170)).toBe(170);
    expect(roundCount('all', 0)).toBe(20);
    expect(roundCount(null, 5)).toBe(20);
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport(AREA_CODES.slice(0, 60).map((a) => `${a.code};;x`).join('\n')), Date.UTC(2026, 11, 2));
    const tasks = buildAreaPractice(root.courses[AREA_COURSE_ID].items, 60, seededRng(4), '2026-12-02');
    expect(new Set(tasks.map((t) => t.itemId)).size).toBe(60);
  });

  it('practice "all codes" also takes codes never learned, due ones first', () => {
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport('201;;x\n202;;x'), Date.UTC(2026, 11, 2));
    const items = root.courses[AREA_COURSE_ID].items;
    expect(buildAreaPractice(items, 50, seededRng(5), '2026-12-02')).toHaveLength(50);
    expect(new Set(buildAreaPractice(items, 50, seededRng(5), '2026-12-02').map((t) => t.itemId)).size).toBe(2);
    const all = buildAreaPractice(items, 30, seededRng(5), '2026-12-02', undefined, true);
    expect(new Set(all.map((t) => t.itemId)).size).toBe(30);
    expect(all.map((t) => t.itemId)).toEqual(expect.arrayContaining(['ac:201', 'ac:202']));
  });

  it('most often wrong: by wrong answers, then by share', () => {
    const p = (wrong: number, seen: number) => ({ box: 1, due: null, last: 1, intro: 1, seen, ok: seen - wrong, retry: 0, wrong, lapses: wrong, streak: 0, promotedDay: null, days: 0, lastOkDay: null, recent: '' });
    const list = mostWrongAreas({ 'ac:201': p(2, 10), 'ac:202': p(4, 9), 'ac:203': p(2, 3), 'ac:204': p(0, 5) });
    expect(list.map((x) => x.id)).toEqual(['ac:202', 'ac:203', 'ac:201']);
  });

  it('learning path blocks by hundreds keep every lesson once', () => {
    expect(AREA_BLOCKS.map((b) => b.digit)).toEqual(['2', '3', '4', '5', '6', '7', '8', '9']);
    expect(AREA_BLOCKS.flatMap((b) => b.lessons)).toEqual(AREA_LESSONS);
  });

  it('practice takes due codes first', () => {
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport('201;;x\n202;;x'), Date.UTC(2026, 11, 2));
    const items = root.courses[AREA_COURSE_ID].items;
    const tasks = buildAreaPractice(items, 4, seededRng(2), '2026-12-02');
    expect(new Set(tasks.map((t) => t.itemId))).toEqual(new Set(['ac:201', 'ac:202']));
  });
});

describe('Vorwahlen: Import der Merksprüche', () => {
  const csv = '\uFEFFVorwahl;Merkspruch;bekannt\r\n201\u00a0;"Boah; was ist denn bitte in Jersey";x\r\n202;Barack OBama;x\r\n501;End of Arkansas Little Rock;\r\n999;Gibt es nicht;x\r\n';

  it('reads Excel CSV with quotes, a header, non-breaking spaces and unknown codes', () => {
    const imp = parseNoteImport(csv);
    expect(imp.rows.map((r) => r.code)).toEqual(['201', '202', '501']);
    expect(imp.rows[0].note).toBe('Boah; was ist denn bitte in Jersey');
    expect(imp.rows.map((r) => r.known)).toEqual([true, true, false]);
    expect(imp.unknown).toEqual(['999']);
    expect(parseNoteImport('203\tBridgepOrt Conneticut\tx').rows[0]).toEqual({ code: '203', note: 'BridgepOrt Conneticut', known: true });
  });

  it('notes only for the importing player; known codes are familiar and due today; nothing is lowered', () => {
    const now = Date.UTC(2026, 11, 2, 12);
    const before = emptyRoot('de', 1);
    expect(summarizeImport(before, parseNoteImport(csv))).toEqual({ notes: 3, replaced: 0, known: 2 });
    const root = applyNoteImport(before, parseNoteImport(csv), now);
    const cp = root.courses[AREA_COURSE_ID];
    expect(noteOf(cp.notes, 'ac:202')).toBe('Barack OBama');
    expect(cp.items['ac:201']).toMatchObject({ box: 3, due: '2026-12-02' });
    expect(cp.items['ac:501']).toBeUndefined();
    const again = applyNoteImport(root, parseNoteImport('202;;x'), now + 1000);
    expect(noteOf(again.courses[AREA_COURSE_ID].notes, 'ac:202')).toBe('Barack OBama');
    expect(again.courses[AREA_COURSE_ID].items['ac:201'].box).toBe(3);
  });

  it('a lesson whose codes are all known counts as placed', () => {
    const lines = AREA_LESSONS[0].ids.map((id) => `${id.slice(3)};;x`).join('\n');
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport(lines), 5);
    expect(root.courses[AREA_COURSE_ID].lessons[AREA_LESSONS[0].id]?.placed).toBe(true);
    expect(root.courses[AREA_COURSE_ID].lessons[AREA_LESSONS[1].id]).toBeUndefined();
  });

  it('a placed lesson opens again when a new code joins it; only the new code gets a card', () => {
    const lesson = AREA_LESSONS.find((l) => l.ids.includes('ac:465'))!;
    const others = AREA_CODES.map((a) => a.id).filter((id) => id !== 'ac:465');
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport(others.map((id) => `${id.slice(3)};;x`).join('\n')), 5);
    const cp = root.courses[AREA_COURSE_ID];
    const all = { ...cp, lessons: Object.fromEntries(AREA_LESSONS.map((l) => [l.id, { completedAt: 5, times: 0, bestCorrect: 0, bestTotal: 0, placed: true }])) };
    expect(nextAreaLesson(all)?.id).toBe(lesson.id);
    const intros = buildAreaLesson(lesson, cp.items, seededRng(3)).filter((t) => t.kind === 'intro');
    expect(intros.map((t) => t.itemId)).toEqual(['ac:465']);
  });

  it('export reads back to the same notes and survives a reload', () => {
    const root = applyNoteImport(emptyRoot('de', 1), parseNoteImport(csv), 5);
    const back = parseNoteImport(exportNotesCsv(root));
    expect(back.rows.find((r) => r.code === '201')).toEqual({ code: '201', note: 'Boah; was ist denn bitte in Jersey', known: true });
    const reloaded = migrate(JSON.parse(JSON.stringify(root)));
    expect(noteOf(reloaded.courses[AREA_COURSE_ID].notes, 'ac:201')).toBe('Boah; was ist denn bitte in Jersey');
  });
});

describe('Vorwahlen: Karte', () => {
  const shapes = new Set((areaMap as { shapes: { id: string }[] }).shapes.map((x) => x.id));

  it('every code of the USA and Canada has map regions that exist; the Caribbean has none', () => {
    for (const a of AREA_CODES) {
      const caribbean = /Puerto Rico|Jamaica|Bahamas|Barbados|Dominican|Guam|Virgin Islands|Samoa|Mariana|Cayman|Bermuda|Trinidad|Grenada|Anguilla|Antigua|Montserrat|Maarten|Lucia|Dominica|Vincent|Kitts|Turks/.test(a.place);
      expect(hasMap(a.code), a.code).toBe(!caribbean);
      for (const r of regionsOf(a.code)) expect(shapes.has(r), r).toBe(true);
    }
    for (const id of shapes) expect(codesOfRegion(id).length, id).toBeGreaterThan(0);
  });

  it('every city of the course in the USA and Canada is on the map, inside the box of its area', () => {
    const shapesById = new Map((areaMap as { shapes: { id: string; box: number[] }[] }).shapes.map((x) => [x.id, x]));
    const places = new Set(AREA_CODES.filter((a) => hasMap(a.code) && /, [A-Z]{2}$/.test(a.place)).map((a) => a.place));
    const cities = areaCities as { place: string; x: number; y: number }[];
    expect(new Set(cities.map((c) => c.place))).toEqual(places);
    for (const c of cities) {
      const boxes = AREA_CODES.filter((a) => a.place === c.place).flatMap((a) => regionsOf(a.code)).map((r) => shapesById.get(r)!.box);
      expect(boxes.some((b) => c.x >= b[0] - 1 && c.x <= b[2] + 1 && c.y >= b[1] - 1 && c.y <= b[3] + 1), c.place).toBe(true);
    }
  });

  it('overlays cover the areas of their original codes', () => {
    expect(regionsOf('917')).toEqual(['acr:212', 'acr:718']);
    expect(codesOfRegion('acr:212')).toEqual(expect.arrayContaining(['212', '332', '646', '917']));
    expect(regionsOf('738')).toEqual(regionsOf('323'));
    expect(regionsOf('321')).toEqual(expect.arrayContaining(['acr:321', 'acr:407']));
  });

  it('"where is it?": any area of the code is right; a wrong click names the area', () => {
    expect(checkPick(ac('917'), 'acr:718').verdict).toBe('right');
    const w = checkPick(ac('213'), 'acr:312');
    expect(w.verdict === 'wrong' && w.other?.place).toBe('Chicago, IL');
  });

  it('"which code is marked?": every code that serves the whole marked area is right', () => {
    expect(checkMarked(ac('212'), '646').verdict).toBe('right');
    expect(checkMarked(ac('212'), '917').verdict).toBe('right');
    expect(checkMarked(ac('917'), '212').verdict).toBe('near');
    expect(checkMarked(ac('212'), '718').verdict).toBe('near');
    expect(checkMarked(ac('212'), '305').verdict).toBe('wrong');
  });

  it('lessons ask for the map in the USA and Canada; "only map" practice skips the Caribbean', () => {
    const first = buildAreaLesson(AREA_LESSONS[0], {}, seededRng(6));
    expect(first.filter((t) => t.kind === 'onMap').length).toBe(AREA_LESSONS[0].ids.filter((id) => hasMap(id.slice(3))).length);
    const all = buildAreaPractice({}, 80, seededRng(7), '2026-12-02', undefined, true, 'map');
    expect(all.every((t) => (t.kind === 'onMap' || t.kind === 'fromMap') && hasMap(t.itemId.slice(3)))).toBe(true);
    const typed = buildAreaPractice({}, 40, seededRng(8), '2026-12-02', undefined, true, 'type');
    expect(typed.every((t) => t.kind === 'toPlace' || t.kind === 'toCode')).toBe(true);
  });

  it('another area of the right state is a hint, not a mistake', () => {
    expect(checkPick(ac('213'), 'acr:310')).toEqual({ verdict: 'near', other: { code: '310', place: 'Los Angeles, CA' } });
    expect(checkPick(ac('213'), 'acr:312').verdict).toBe('wrong');
    expect(checkMarked(ac('213'), '415')).toMatchObject({ verdict: 'near' });
    expect(checkMarked(ac('917'), '212')).toMatchObject({ verdict: 'near', part: true });
    expect(checkMarked(ac('213'), '312').verdict).toBe('wrong');
    let s = startAreaSession([{ key: 'm', kind: 'onMap', itemId: 'ac:213' }]);
    s = answerArea(s, 'acr:310');
    expect(s.phase).toBe('answer');
    expect(s.near).toMatchObject({ code: '310', region: 'acr:310' });
    expect(s.answers).toHaveLength(0);
    s = answerArea(s, 'acr:213');
    expect(s.answers[0].result).toBe('C');
    expect(s.near).toBeNull();
  });

  it('direction: only "code → place" (typed and on the map) or only "place → code"', () => {
    const fwd = buildAreaPractice({}, 60, seededRng(10), '2026-12-02', undefined, true, 'mixed', 'all', 'toPlace');
    expect(new Set(fwd.map((t) => t.kind))).toEqual(new Set(['toPlace', 'onMap']));
    const back = buildAreaPractice({}, 60, seededRng(11), '2026-12-02', undefined, true, 'mixed', 'all', 'toCode');
    expect(new Set(back.map((t) => t.kind))).toEqual(new Set(['toCode', 'fromMap']));
    const typed = buildAreaPractice({}, 30, seededRng(12), '2026-12-02', undefined, true, 'type', 'all', 'toCode');
    expect(typed.every((t) => t.kind === 'toCode')).toBe(true);
    const lesson = buildAreaLesson(AREA_LESSONS[0], {}, seededRng(13), 'toCode').filter((t) => t.kind !== 'intro');
    expect(new Set(lesson.map((t) => t.kind))).toEqual(new Set(['toCode', 'fromMap']));
    expect(buildAreaLesson(AREA_LESSONS[0], {}, seededRng(13), 'toPlace').some((t) => t.kind === 'toCode' || t.kind === 'fromMap')).toBe(false);
  });

  it('USA or Canada only', () => {
    expect([countryOf('212'), countryOf('416'), countryOf('867'), countryOf('902'), countryOf('787'), countryOf('907')]).toEqual(['us', 'ca', 'ca', 'ca', 'other', 'us']);
    const ca = buildAreaPractice({}, 60, seededRng(9), '2026-12-02', undefined, true, 'mixed', 'ca');
    expect(ca.every((t) => countryOf(t.itemId.slice(3)) === 'ca')).toBe(true);
    expect(new Set(ca.map((t) => t.itemId)).size).toBe(AREA_CODES.filter((a) => countryOf(a.code) === 'ca').length);
  });

  it('a map answer grades and credits like the typed ones', () => {
    let s = startAreaSession([{ key: 'm', kind: 'onMap', itemId: 'ac:917' }, { key: 'f', kind: 'fromMap', itemId: 'ac:212' }]);
    s = answerArea(s, 'acr:212');
    expect(s.answers[0]).toMatchObject({ itemId: 'ac:917', result: 'C' });
    s = nextArea(s);
    s = answerArea(s, '646');
    expect(s.answers[1]).toMatchObject({ itemId: 'ac:646', askedId: 'ac:212', result: 'C' });
  });
});
