import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AREA_BY_ID,
  AREA_CODES,
  AREA_COURSE_ID,
  AREA_LESSONS,
  areaDue,
  areaLessonDone,
  areaKnown,
  areaStarted,
  exportNotesCsv,
  nextAreaLesson,
  normPlace,
  parseNoteImport,
  summarizeImport,
  type NoteImport,
} from '../../domain/areaCodes';
import { masteryState } from '../../domain/srs';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progressStore';
import { Button, Card, MasteryLegend, Modal, ProgressBar, StateDot } from '../../ui/primitives';
import { TopBar } from '../../ui/TopBar';
import { LessonWay } from '../learn/LessonWay';
import { NextGoals } from '../achievements/AchievementParts';
import { SiteFooter } from '../legal/SiteFooter';
import { AreaCard, DigitLegend } from './AreaParts';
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
            {due > 0 && (
              <Button variant="primary" onClick={() => navigate('/areacodes/practice')}>
                {t('ac.review')} ({Math.min(20, due)})
              </Button>
            )}
            {next && (
              <Button variant={due > 0 ? 'secondary' : 'primary'} onClick={() => navigate(`/areacodes/lesson/${next.id}`)}>
                {started ? t('home.continue') : t('ac.startHere')}
              </Button>
            )}
            {due === 0 && (
              <Button variant={next ? 'secondary' : 'primary'} disabled={started === 0} onClick={() => navigate('/areacodes/practice')}>
                {t('home.practice')}
              </Button>
            )}
          </div>
        </Card>

        <Card className="ac-legend-card">
          <h2 className="card-label">{t('ac.digits')}</h2>
          <p className="muted small">{t('ac.digitsHint')}</p>
          <DigitLegend />
        </Card>

        <ImportCard defaultOpen={!cp?.notes || !Object.values(cp.notes).some((n) => n.t)} />
        <NextGoals courseId={AREA_COURSE_ID} index={null} />

        <section className="ac-lessons">
          <h2 className="section-label">{t('ac.lessons')}</h2>
          <LessonWay
            scrollToNext={false}
            onOpen={(id) => navigate(`/areacodes/lesson/${id}`)}
            stops={AREA_LESSONS.map((l) => {
              const rec = cp?.lessons[l.id];
              return {
                id: l.id,
                number: l.number,
                title: t('ac.lessonTitle', { from: l.from, to: l.to }),
                preview: <span className="tabular">{l.ids.slice(0, 5).map((id) => AREA_BY_ID.get(id)!.code).join(' ')} …</span>,
                done: areaLessonDone(l, cp),
                next: next?.id === l.id,
                status: rec && areaLessonDone(l, cp) ? (rec.placed ? t('learn.placed') : t('learn.best', { c: rec.bestCorrect, t: rec.bestTotal })) : undefined,
              };
            })}
          />
        </section>

        <AllCodes onOpen={setOpen} />
      </main>
      <SiteFooter />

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
