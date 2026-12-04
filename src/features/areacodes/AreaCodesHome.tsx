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

/** Course page of „Vorwahlen“: progress, digit letters, import, lessons and all codes. */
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
  const practiceCount = Math.min(roundCount(round, poolSize), poolSize);

  return (
    <div className="app-shell">
      <TopBar />
      <main className="page ac-page">
        <header className="section-head">
          <h1 className="page-title">{t('ac.title')}</h1>
          <p className="muted">{t('ac.subtitle')}</p>
        </header>

        <Card className="ac-summary">
          <ProgressBar value={known / total} label={t('ac.known', { n: known, total })} />
          <p className="muted small">
            {t('ac.known', { n: known, total })} · {t('ac.started', { n: started })}
            {due > 0 && <> · <strong className="accent">{t('ac.due', { n: due })}</strong></>}
          </p>
          <div className="actions">
            {next && (
              <Button variant="primary" onClick={() => navigate(`/areacodes/lesson/${next.id}`)}>
                {started ? t('home.continue') : t('ac.startHere')}
              </Button>
            )}
          </div>
        </Card>

        <Card className="ac-practice">
          <h2 className="card-label">{t('home.practice')}</h2>
          <div className="ltoggle" role="radiogroup" aria-label={t('ac.dir')}>
            <span className="ltoggle-label">{t('ac.dir')}</span>
            {DIRECTIONS.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={dir === o} className={`ltoggle-btn${dir === o ? ' is-on' : ''}`} onClick={() => setDir(o)}>
                {o === 'both' ? t('ac.dirBoth') : o === 'toPlace' ? t('ac.dirToPlace') : t('ac.dirToCode')}
              </button>
            ))}
          </div>
          <div className="ltoggle" role="radiogroup" aria-label={t('ac.land')}>
            <span className="ltoggle-label">{t('ac.land')}</span>
            {LANDS.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={land === o} className={`ltoggle-btn${land === o ? ' is-on' : ''}`} onClick={() => setLand(o)}>
                {o === 'all' ? t('ac.landAll') : o === 'us' ? t('ac.landUs') : t('ac.landCa')}
              </button>
            ))}
          </div>
          <div className="ltoggle" role="radiogroup" aria-label={t('ac.pool')}>
            <span className="ltoggle-label">{t('ac.pool')}</span>
            {PRACTICE_POOLS.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={pool === o} className={`ltoggle-btn${pool === o ? ' is-on' : ''}`} onClick={() => setPool(o)}>
                {o === 'all' ? t('ac.poolAll', { n: landCount(land, false) }) : t('ac.poolLearned', { n: landCount(land, true) })}
              </button>
            ))}
          </div>
          <div className="ltoggle" role="radiogroup" aria-label={t('ac.round')}>
            <span className="ltoggle-label">{t('ac.round')}</span>
            {ROUND_SIZES.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={round === o} className={`ltoggle-btn${round === o ? ' is-on' : ''}`} onClick={() => setRound(o)}>
                {o === 'all' ? t('ac.roundAll') : o}
              </button>
            ))}
          </div>
          <div className="ltoggle" role="radiogroup" aria-label={t('ac.mode')}>
            <span className="ltoggle-label">{t('ac.mode')}</span>
            {TASK_MODES.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={mode === o} className={`ltoggle-btn${mode === o ? ' is-on' : ''}`} onClick={() => setMode(o)}>
                {o === 'mixed' ? t('ac.modeMixed') : o === 'type' ? t('ac.modeType') : t('ac.modeMap')}
              </button>
            ))}
          </div>
          {dir !== 'both' && <p className="muted small">{t('ac.dirHint')}</p>}
          {pool === 'all' && <p className="muted small">{t('ac.poolAllHint')}</p>}
          {mode === 'map' && <p className="muted small">{t('ac.modeMapHint')}</p>}
          <div className="actions">
            {dueHere > 0 && (
              <Button variant="primary" onClick={() => navigate(`/areacodes/practice?${query}&pool=due`)}>
                {t('ac.review')} ({Math.min(roundCount(round, dueHere), dueHere)})
              </Button>
            )}
            <Button variant={dueHere > 0 ? 'secondary' : 'primary'} disabled={pool === 'learned' && started === 0} onClick={() => navigate(`/areacodes/practice?${query}&pool=${pool}`)}>
              {poolSize > 0 ? t('ac.practiceGo', { n: practiceCount }) : t('home.practice')}
            </Button>
          </div>
        </Card>

        <Card className="ac-legend-card">
          <h2 className="card-label">{t('ac.digits')}</h2>
          <p className="muted small">{t('ac.digitsHint')}</p>
          <DigitLegend />
        </Card>

        <Card className="ac-map-card">
          <h2 className="card-label">{t('ac.map')}</h2>
          <p className="muted small">{t('ac.mapHint')}</p>
          <AreaMapView context="explore" onPick={setRegion} minFrame={1} nameAreas title={t('ac.map')} />
        </Card>

        <MostWrong onOpen={setOpen} />
        <ImportCard defaultOpen={!cp?.notes || !Object.values(cp.notes).some((n) => n.t)} />
        <NextGoals courseId={AREA_COURSE_ID} index={null} />

        <section className="ac-lessons">
          <h2 className="section-label">{t('ac.lessons')}</h2>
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
                  return {
                    id: l.id,
                    number: l.number,
                    title: t('ac.lessonTitle', { from: l.from, to: l.to }),
                    preview: <span className="tabular">{l.ids.slice(0, 5).map((id) => AREA_BY_ID.get(id)!.code).join(' ')} …</span>,
                    done,
                    next: next?.id === l.id,
                    status: done ? (!rec || rec.placed ? t('learn.placed') : t('learn.best', { c: rec.bestCorrect, t: rec.bestTotal })) : undefined,
                  };
                })}
              />
            );
            // Finished blocks fold into a milestone sign, so the recommended lesson is close to the top.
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

        <AllCodes onOpen={setOpen} />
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

function AllCodes({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useT();
  const cp = useProgress((s) => s.root.courses[AREA_COURSE_ID]);
  const items = cp?.items ?? NO_ITEMS;
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim();
    if (!q) return AREA_CODES;
    const digits = q.replace(/\D/g, '');
    const n = normPlace(q);
    return AREA_CODES.filter((a) => (digits && /^\d+$/.test(q.replace(/\s/g, '')) ? a.code.startsWith(digits) : normPlace(a.place).includes(n)));
  }, [query]);
  return (
    <section>
      <h2 className="section-label">{t('ac.all')}</h2>
      <p className="muted small">{t('ac.allHint')}</p>
      <MasteryLegend />
      <input className="text-input ac-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('ac.search')} aria-label={t('ac.search')} />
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

/** Import of the player's own Merksprüche (and which codes they already know). */
function ImportCard({ defaultOpen }: { defaultOpen: boolean }) {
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
      <summary className="ac-import-summary">{t('ac.import.title')}</summary>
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
