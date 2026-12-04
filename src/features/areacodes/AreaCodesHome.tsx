import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AREA_BY_ID,
  AREA_CODES,
  AREA_BLOCKS,
  AREA_COURSE_ID,
  type AreaLesson,
  areaDue,
  areaLessonDone,
  areaKnown,
  areaStarted,
  codesOfRegion,
  exportNotesCsv,
  hasMap,
  TASK_MODES,
  DIRECTIONS,
  type Direction,
  inLand,
  LANDS,
  type Land,
  type TaskMode,
  mostWrongAreas,
  nextAreaLesson,
  normPlace,
  parseNoteImport,
  roundCount,
  ROUND_SIZES,
  PRACTICE_POOLS,
  type RoundSize,
  summarizeImport,
  type NoteImport,
} from '../../domain/areaCodes';
import { isDue, masteryState } from '../../domain/srs';
import type { CourseProgress } from '../../domain/progress';
import { dayKey } from '../../domain/dates';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progressStore';
import { Button, Card, MasteryLegend, Modal, ProgressBar, StateDot } from '../../ui/primitives';
import { TopBar } from '../../ui/TopBar';
import { LessonWay } from '../learn/LessonWay';
import { NextGoals } from '../achievements/AchievementParts';
import { SiteFooter } from '../legal/SiteFooter';
import { AreaCard, DigitLegend } from './AreaParts';
import { AreaMapView } from './AreaMap';
import { DIR_KEY, usePref } from './prefs';
import './areacodes.css';

const NO_ITEMS = {};
const TABS = ['path', 'map', 'all'] as const;
type Tab = (typeof TABS)[number];

/** A row of choices (radio buttons) for the practice settings. */
function Toggle<T extends string>({ label, value, options, onChange, text }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; text: (o: T) => string }) {
  return (
    <div className="ltoggle" role="radiogroup" aria-label={label}>
      <span className="ltoggle-label">{label}</span>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} className={`ltoggle-btn${value === o ? ' is-on' : ''}`} onClick={() => onChange(o)}>
          {text(o)}
        </button>
      ))}
    </div>
  );
}

/**
 * 3: learning path by hundreds. Finished hundreds are milestones, the one with
 * the next lesson is open, the others are one folded line each.
 */
function LessonPath({ cp, next }: { cp: CourseProgress | undefined; next: AreaLesson | undefined }) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <section className="ac-lessons" aria-label={t('ac.lessons')}>
      {AREA_BLOCKS.map((block, bi) => {
        const doneCount = block.lessons.filter((l) => areaLessonDone(l, cp)).length;
        const title = t('ac.block', { d: block.digit });
        const way = (
          <LessonWay
            scrollToNext={false}
            onOpen={(id) => navigate(`/areacodes/lesson/${id}`)}
            stops={block.lessons.map((l: AreaLesson) => {
              const rec = cp?.lessons[l.id];
              const done = areaLessonDone(l, cp);
              const fresh = l.ids.filter((id) => (cp?.items[id]?.box ?? 0) === 0).map((id) => AREA_BY_ID.get(id)!.code);
              return {
                id: l.id,
                number: l.number,
                title: t('ac.lessonTitle', { from: l.from, to: l.to }),
                preview:
                  !done && fresh.length > 0 && fresh.length < l.ids.length ? (
                    <span className="tabular">{t('ac.newInLesson', { n: fresh.length, codes: fresh.join(', ') })}</span>
                  ) : (
                    <span className="tabular">{l.ids.slice(0, 5).map((id) => AREA_BY_ID.get(id)!.code).join(' ')} …</span>
                  ),
                done,
                next: next?.id === l.id,
                status: done ? (!rec || rec.placed ? t('learn.placed') : t('learn.best', { c: rec.bestCorrect, t: rec.bestTotal })) : undefined,
              };
            })}
          />
        );
        if (doneCount === block.lessons.length) {
          return (
            <details key={block.digit} className="way-milestone">
              <summary>
                <span className="way-milestone-inner">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d="M5 21V3M5 4h12l-2.5 4 2.5 4H5" />
                  </svg>
                  <span className="way-milestone-text">
                    <h3>{title}</h3>
                    <span className="way-milestone-note">{t('learn.milestone', { n: block.lessons.length })}</span>
                  </span>
                  <span className="way-milestone-chevron" aria-hidden="true" />
                </span>
              </summary>
              {way}
            </details>
          );
        }
        if (!next || !block.lessons.some((l) => l.id === next.id)) {
          return (
            <details key={block.digit} className="ac-block-closed">
              <summary>
                <span>
                  <strong>{title}</strong> · {t('ac.blockCount', { d: doneCount, l: block.lessons.length })}
                </span>
                <span className="way-milestone-chevron" aria-hidden="true" />
              </summary>
              {way}
            </details>
          );
        }
        return (
          <section key={block.digit} className="way-phase">
            <div className="way-phase-head">
              <div>
                <div className="way-phase-kicker">{t('learn.section', { n: bi + 1, total: AREA_BLOCKS.length, d: doneCount, l: block.lessons.length })}</div>
                <h3 className="way-phase-title">{title}</h3>
              </div>
            </div>
            <div className="way-phase-bar" aria-hidden="true">
              <span style={{ width: `${(doneCount / block.lessons.length) * 100}%` }} />
            </div>
            {way}
          </section>
        );
      })}
    </section>
  );
}

/** Course page of „Vorwahlen“: progress and main buttons, then tabs (learning path, map, all codes), Merksprüche at the end. */
export default function AreaCodesHome() {
  const t = useT();
  const navigate = useNavigate();
  const cp = useProgress((s) => s.root.courses[AREA_COURSE_ID]);
  const items = cp?.items ?? NO_ITEMS;
  const syncAchievements = useProgress((s) => s.syncAchievements);
  useEffect(() => syncAchievements(AREA_COURSE_ID, null), [syncAchievements]);
  const [open, setOpen] = useState<string | null>(null);
  const next = nextAreaLesson(cp);
  const known = areaKnown(items);
  const started = areaStarted(items);
  const due = areaDue(items);
  const total = AREA_CODES.length;
  const [round, setRound] = usePref<RoundSize>('sylareads.areacodes.round', ROUND_SIZES, '20');
  const [pool, setPool] = usePref<(typeof PRACTICE_POOLS)[number]>('sylareads.areacodes.pool', PRACTICE_POOLS, 'learned');
  const [mode, setMode] = usePref<TaskMode>('sylareads.areacodes.mode', TASK_MODES, 'mixed');
  const [land, setLand] = usePref<Land>('sylareads.areacodes.land', LANDS, 'all');
  const [dir, setDir] = usePref<Direction>(DIR_KEY, DIRECTIONS, 'both');
  const fits = (a: (typeof AREA_CODES)[number]) => (mode !== 'map' || hasMap(a.code)) && inLand(a.code, land);
  const poolSize = AREA_CODES.filter((a) => fits(a) && (pool === 'all' || (items[a.id]?.box ?? 0) >= 1)).length;
  const landCount = (l: Land, learned: boolean) => AREA_CODES.filter((a) => inLand(a.code, l) && (!learned || (items[a.id]?.box ?? 0) >= 1)).length;
  const dueHere = AREA_CODES.filter((a) => fits(a) && isDue(items[a.id], dayKey())).length;
  const query = `n=${round}&mode=${mode}&land=${land}&dir=${dir}`;
  const [region, setRegion] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tab, setTab] = usePref<Tab>('sylareads.areacodes.tab', TABS, 'path');
  const practiceCount = Math.min(roundCount(round, poolSize), poolSize);

  const settingsLine = [
    dir === 'both' ? t('ac.dirBothLong') : dir === 'toPlace' ? t('ac.dirToPlace') : t('ac.dirToCode'),
    land === 'all' ? t('ac.landAllLong') : land === 'us' ? t('ac.landUs') : t('ac.landCa'),
    pool === 'all' ? t('ac.poolAllShort') : t('ac.poolLearnedShort'),
    round === 'all' ? t('ac.roundAll') : round,
    mode === 'mixed' ? t('ac.modeMixed') : mode === 'type' ? t('ac.modeType') : t('ac.modeMap'),
  ].join(' · ');
  const practiceButton = (variant: 'primary' | 'secondary') => (
    <Button variant={variant} disabled={poolSize === 0} onClick={() => navigate(`/areacodes/practice?${query}&pool=${pool}`)}>
      {poolSize > 0 ? t('ac.practiceGo', { n: practiceCount }) : t('home.practice')}
    </Button>
  );

  return (
    <div className="app-shell">
      <TopBar />
      <main className="page ac-page">
        <header className="section-head">
          <h1 className="page-title">{t('ac.title')}</h1>
          <p className="muted">{t('ac.subtitle')}</p>
        </header>

        {/* 1: progress, the two main buttons, the practice settings folded into one line */}
        <Card className="ac-summary">
          <ProgressBar value={known / total} label={t('ac.known', { n: known, total })} />
          <p className="muted small">
            {t('ac.known', { n: known, total })}
            {due > 0 && (
              <>
                {' · '}
                <strong className="accent">{t('ac.due', { n: due })}</strong>
              </>
            )}
          </p>
          <div className="ac-main-actions">
            {dueHere > 0 ? (
              <Button variant="primary" onClick={() => navigate(`/areacodes/practice?${query}&pool=due`)}>
                {t('ac.review')} ({Math.min(roundCount(round, dueHere), dueHere)})
              </Button>
            ) : (
              practiceButton(next ? 'secondary' : 'primary')
            )}
            {next && (
              <Button variant={dueHere > 0 ? 'secondary' : 'primary'} onClick={() => navigate(`/areacodes/lesson/${next.id}`)}>
                {started ? t('home.continue') : t('ac.startHere')}
              </Button>
            )}
          </div>
          <button type="button" className="ac-settings-line" aria-expanded={settingsOpen} aria-controls="ac-settings" onClick={() => setSettingsOpen(!settingsOpen)}>
            <span>{settingsLine}</span>
            <strong>{settingsOpen ? t('ac.settingsDone') : t('ac.settingsEdit')}</strong>
          </button>
          {settingsOpen && (
            <div id="ac-settings" className="ac-settings">
              <Toggle label={t('ac.dir')} value={dir} options={DIRECTIONS} onChange={setDir} text={(o) => (o === 'both' ? t('ac.dirBoth') : o === 'toPlace' ? t('ac.dirToPlace') : t('ac.dirToCode'))} />
              <Toggle label={t('ac.land')} value={land} options={LANDS} onChange={setLand} text={(o) => (o === 'all' ? t('ac.landAll') : o === 'us' ? t('ac.landUs') : t('ac.landCa'))} />
              <Toggle
                label={t('ac.pool')}
                value={pool}
                options={PRACTICE_POOLS}
                onChange={setPool}
                text={(o) => (o === 'all' ? t('ac.poolAll', { n: landCount(land, false) }) : t('ac.poolLearned', { n: landCount(land, true) }))}
              />
              <Toggle label={t('ac.round')} value={round} options={ROUND_SIZES} onChange={setRound} text={(o) => (o === 'all' ? t('ac.roundAll') : o)} />
              <Toggle label={t('ac.mode')} value={mode} options={TASK_MODES} onChange={setMode} text={(o) => (o === 'mixed' ? t('ac.modeMixed') : o === 'type' ? t('ac.modeType') : t('ac.modeMap'))} />
              {dir !== 'both' && <p className="muted small">{t('ac.dirHint')}</p>}
              {pool === 'all' && <p className="muted small">{t('ac.poolAllHint')}</p>}
              {mode === 'map' && <p className="muted small">{t('ac.modeMapHint')}</p>}
              {dueHere > 0 && <div className="actions">{practiceButton('secondary')}</div>}
            </div>
          )}
        </Card>

        <MostWrong onOpen={setOpen} />

        {/* 2: one of learning path, map, all codes at a time */}
        <div className="ac-tabs" role="tablist" aria-label={t('ac.title')}>
          {TABS.map((k) => (
            <button key={k} type="button" role="tab" id={`ac-tab-${k}`} aria-selected={tab === k} aria-controls={`ac-panel-${k}`} className={`ac-tab${tab === k ? ' is-on' : ''}`} onClick={() => setTab(k)}>
              {k === 'path' ? t('ac.tabPath') : k === 'map' ? t('ac.map') : t('ac.all')}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`ac-panel-${tab}`} aria-labelledby={`ac-tab-${tab}`} className="ac-panel">
          {tab === 'path' && (
            <>
              <LessonPath cp={cp} next={next} />
              <NextGoals courseId={AREA_COURSE_ID} index={null} />
            </>
          )}
          {tab === 'map' && (
            <Card className="ac-map-card">
              <p className="muted small">{t('ac.mapHint')}</p>
              <AreaMapView context="explore" onPick={setRegion} minFrame={1} nameAreas title={t('ac.map')} />
            </Card>
          )}
          {tab === 'all' && <AllCodes onOpen={setOpen} startDigit={next?.from[0] ?? '2'} />}
        </div>

        {/* 5: Merksprüche: digit letters, import, backup */}
        <Mnemonics defaultOpen={!cp?.notes || !Object.values(cp.notes).some((n) => n.t)} />
      </main>
      <SiteFooter />

      <Modal open={!!region && !open} onClose={() => setRegion(null)} title={t('ac.regionTitle')}>
        {region && (
          <ul className="ac-worst-list">
            {codesOfRegion(region).map((code) => {
              const a = AREA_CODES.find((x) => x.code === code)!;
              return (
                <li key={code}>
                  <button type="button" className="ac-worst-item ac-region-item" onClick={() => setOpen(a.id)}>
                    <StateDot state={masteryState(items[a.id])} />
                    <span className="ac-worst-code tabular">{code}</span>
                    <span className="ac-worst-place">{a.place}</span>
                    <span className="ac-tile-note">{cp?.notes?.[a.id]?.t ? '✎' : ''}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="actions">
          <Button variant="primary" onClick={() => setRegion(null)}>
            {t('common.close')}
          </Button>
        </div>
      </Modal>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${AREA_BY_ID.get(open)!.code} · ${AREA_BY_ID.get(open)!.place}` : ''}>
        {open && <AreaCard itemId={open} />}
        <div className="actions">
          <Button variant="primary" onClick={() => setOpen(null)}>
            {t('common.close')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/** The codes answered wrong most often, with a round of exactly these. */
function MostWrong({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useT();
  const navigate = useNavigate();
  const items = useProgress((s) => s.root.courses[AREA_COURSE_ID]?.items) ?? NO_ITEMS;
  const list = mostWrongAreas(items);
  if (!list.length) return null;
  return (
    <Card className="ac-worst">
      <h2 className="card-label">{t('ac.worst')}</h2>
      <p className="muted small">{t('ac.worstHint')}</p>
      <ul className="ac-worst-list">
        {list.map((x) => {
          const a = AREA_BY_ID.get(x.id)!;
          return (
            <li key={x.id}>
              <button type="button" className="ac-worst-item" onClick={() => onOpen(x.id)}>
                <StateDot state={masteryState(items[x.id])} />
                <span className="ac-worst-code tabular">{a.code}</span>
                <span className="ac-worst-place">{a.place}</span>
                <span className="ac-worst-n tabular">{t('ac.worstCount', { n: x.wrong })}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="actions">
        <Button variant="secondary" onClick={() => navigate(`/areacodes/practice?ids=${list.map((x) => x.id).join(',')}`)}>
          {t('ac.worstPractise')}
        </Button>
      </div>
    </Card>
  );
}

/** 4: all codes: search over everything, otherwise one hundred at a time. */
function AllCodes({ onOpen, startDigit }: { onOpen: (id: string) => void; startDigit: string }) {
  const t = useT();
  const cp = useProgress((s) => s.root.courses[AREA_COURSE_ID]);
  const items = cp?.items ?? NO_ITEMS;
  const [query, setQuery] = useState('');
  const [digit, setDigit] = useState(startDigit);
  const shown = useMemo(() => {
    const q = query.trim();
    if (!q) return AREA_CODES.filter((a) => a.code[0] === digit);
    const digits = q.replace(/\D/g, '');
    const n = normPlace(q);
    return AREA_CODES.filter((a) => (digits && /^\d+$/.test(q.replace(/\s/g, '')) ? a.code.startsWith(digits) : normPlace(a.place).includes(n)));
  }, [query, digit]);
  return (
    <section className="card ac-all">
      <input className="text-input ac-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('ac.search')} aria-label={t('ac.search')} />
      {!query.trim() && (
        <div className="ac-hundreds" role="radiogroup" aria-label={t('ac.all')}>
          {AREA_BLOCKS.map((b) => (
            <button key={b.digit} type="button" role="radio" aria-checked={digit === b.digit} className={`toggle${digit === b.digit ? ' is-on' : ''}`} onClick={() => setDigit(b.digit)}>
              {b.digit}xx
            </button>
          ))}
        </div>
      )}
      <p className="muted small">{t('ac.allHint')}</p>
      <MasteryLegend />
      {shown.length === 0 && <p className="muted">{t('ac.noMatch')}</p>}
      <div className="ac-grid">
        {shown.map((a) => (
          <button key={a.id} type="button" className="ac-tile" onClick={() => onOpen(a.id)}>
            <span className="ac-tile-code tabular">
              <StateDot state={masteryState(items[a.id])} /> {a.code}
              {cp?.notes?.[a.id]?.t && (
                <span className="ac-tile-note" aria-label={t('ac.withNote')}>
                  ✎
                </span>
              )}
            </span>
            <span className="ac-tile-place">{a.place}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** 5: digit letters, import and backup of the player's own Merksprüche (and which codes they already know). */
function Mnemonics({ defaultOpen }: { defaultOpen: boolean }) {
  const t = useT();
  const root = useProgress((s) => s.root);
  const importAreaNotes = useProgress((s) => s.importAreaNotes);
  const [text, setText] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  // Open at first (no Merksprüche yet); afterwards the player decides.
  const [startOpen] = useState(defaultOpen);
  const parsed: NoteImport | null = text.trim() ? parseNoteImport(text) : null;
  const summary = parsed ? summarizeImport(root, parsed) : null;
  const hasNotes = !!root.courses[AREA_COURSE_ID]?.notes && Object.values(root.courses[AREA_COURSE_ID].notes!).some((n) => n.t);

  const readFile = (file: File | undefined) => {
    if (!file) return;
    setDoneMsg('');
    file.text().then(setText);
  };

  const run = () => {
    if (!parsed || !summary) return;
    importAreaNotes(parsed);
    setDoneMsg(t('ac.import.done', { notes: summary.notes, known: summary.known }));
    setText('');
  };

  const download = () => {
    const blob = new Blob(['\uFEFF' + exportNotesCsv(root)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sylareads-merksprueche.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <details className="card ac-import" open={startOpen}>
      <summary className="ac-import-summary">
        <span>
          {t('ac.mnemonics')}
          <span className="muted small ac-import-sub">{t('ac.mnemonicsSub')}</span>
        </span>
        <span className="way-milestone-chevron" aria-hidden="true" />
      </summary>
      <h3 className="card-label">{t('ac.digits')}</h3>
      <p className="muted small">{t('ac.digitsHint')}</p>
      <DigitLegend />
      <h3 className="card-label">{t('ac.import.title')}</h3>
      <p className="muted small">{t('ac.import.text')}</p>
      <div className="actions">
        <label className="btn btn-secondary ac-file">
          {t('ac.import.file')}
          <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
        </label>
        {hasNotes && (
          <button type="button" className="btn btn-ghost" onClick={download}>
            {t('ac.import.export')}
          </button>
        )}
      </div>
      <label className="note-label" htmlFor="ac-import-text">
        {t('ac.import.paste')}
      </label>
      <textarea
        id="ac-import-text"
        className="text-input ac-import-text"
        rows={4}
        value={text}
        placeholder={'201;Merkspruch;x'}
        onChange={(e) => {
          setDoneMsg('');
          setText(e.target.value);
        }}
      />
      {parsed && summary && (
        <div className="ac-import-preview" role="status">
          {parsed.rows.length ? <p>{t('ac.import.preview', { notes: summary.notes, replaced: summary.replaced, known: summary.known })}</p> : <p>{t('ac.import.none')}</p>}
          {parsed.unknown.length > 0 && <p className="muted small">{t('ac.import.unknown', { codes: parsed.unknown.join(', ') })}</p>}
          <div className="actions">
            <Button variant="primary" disabled={!summary.notes && !summary.known} onClick={run}>
              {t('ac.import.go')}
            </Button>
          </div>
        </div>
      )}
      {doneMsg && (
        <p className="ac-import-done" role="status">
          {doneMsg}
        </p>
      )}
    </details>
  );
}
