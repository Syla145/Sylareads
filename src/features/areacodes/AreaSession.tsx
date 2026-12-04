import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { UnlockedList } from '../achievements/AchievementParts';
import { RewardsList } from '../streak/StreakParts';
import { levelFromXp } from '../../domain/gamification';
import { dayKey } from '../../domain/dates';
import { isDue } from '../../domain/srs';
import type { ProgressRoot } from '../../domain/progress';
import {
  answerArea,
  AREA_BY_ID,
  AREA_CODES,
  AREA_COURSE_ID,
  AREA_LESSONS,
  areaScore,
  codesOfPlace,
  codesOfRegion,
  regionsOf,
  type GradedAreaTask,
  TASK_MODES,
  DIRECTIONS,
  type Direction,
  hasMap,
  inLand,
  LANDS,
  type Land,
  type TaskMode,
  roundCount,
  buildAreaLesson,
  buildAreaPractice,
  nextArea,
  nextAreaLesson,
  solidNewAreas,
  startAreaSession,
  type AreaAnswer,
  type AreaLesson,
  type AreaSessionState,
  type AreaTask,
} from '../../domain/areaCodes';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progressStore';
import { Button } from '../../ui/primitives';
import { QuitDialog, type ResultAction, ResultActions } from '../session/SessionParts';
import { isTyping, ownsEnter } from '../../ui/keys';
import { useBackGuard, useGoBack } from '../../ui/useBackGuard';
import { useScrollTop } from '../../ui/useScrollTop';
import { ToneIcon } from '../session/FeedbackPanel';
import { useSheetSpace } from '../session/useSheetSpace';
import { AreaCard, CodeWithLetters, MnemonicEditor, SamePlace } from './AreaParts';
import { AreaMapView, loadAreaMap } from './AreaMap';
import { DIR_KEY, readPref } from './prefs';
import type { Mark } from '../map/MapView';

const PROMPT: Record<GradedAreaTask['kind'], 'ac.askPlace' | 'ac.askCode' | 'ac.askOnMap' | 'ac.askFromMap'> = {
  toPlace: 'ac.askPlace',
  toCode: 'ac.askCode',
  onMap: 'ac.askOnMap',
  fromMap: 'ac.askFromMap',
};

/** Touch screens: no automatic keyboard over a map question. */
const coarsePointer = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
import '../session/sheet.css';
import './areacodes.css';

/** Route for /areacodes/lesson/:lessonId and /areacodes/practice (?ids=… for exactly these codes). */
export default function AreaSessionRoute() {
  const location = useLocation();
  return <AreaSession key={location.key + location.pathname + location.search} />;
}

interface Done {
  state: AreaSessionState;
  before: ProgressRoot;
  after: ProgressRoot;
  unlocked: string[];
}

function AreaSession() {
  const { lessonId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const t = useT();
  const [before] = useState(() => useProgress.getState().root);
  const [done, setDone] = useState<Done | null>(null);
  const finishLesson = useProgress((s) => s.finishLesson);
  const finishPractice = useProgress((s) => s.finishPractice);
  const back = useGoBack('/areacodes');

  const setup = useMemo(() => {
    const items = before.courses[AREA_COURSE_ID]?.items ?? {};
    const lesson = lessonId ? AREA_LESSONS.find((l) => l.id === lessonId) : undefined;
    // direction: from the link, else the choice on the course page (lessons too)
    const dir = (DIRECTIONS as readonly string[]).includes(params.get('dir') ?? '') ? (params.get('dir') as Direction) : readPref(DIR_KEY, DIRECTIONS, 'both');
    if (lesson) return { lesson, tasks: buildAreaLesson(lesson, items, Math.random, dir) };
    const ids = (params.get('ids') ?? '').split(',').filter(Boolean);
    // pool: due (review), learned or all codes
    const pool = params.get('pool') ?? 'due';
    const mode = (TASK_MODES as readonly string[]).includes(params.get('mode') ?? '') ? (params.get('mode') as TaskMode) : 'mixed';
    const land = (LANDS as readonly string[]).includes(params.get('land') ?? '') ? (params.get('land') as Land) : 'all';
    const today = dayKey();
    const fits = (a: (typeof AREA_CODES)[number]) => inLand(a.code, land) && (mode !== 'map' || hasMap(a.code));
    const available = AREA_CODES.filter((a) => fits(a) && (pool === 'all' || (pool === 'learned' ? (items[a.id]?.box ?? 0) >= 1 : isDue(items[a.id], today)))).length;
    const count = ids.length ? Math.min(20, Math.max(8, ids.length * 2)) : roundCount(params.get('n'), available);
    return { lesson: undefined, tasks: buildAreaPractice(items, count, Math.random, today, ids, pool === 'all', mode, land, dir) };
    // built once per session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The map file is large: start loading it with the session when map tasks come up.
  useEffect(() => {
    if (setup.tasks.some((t) => t.kind === 'onMap' || t.kind === 'fromMap' || t.kind === 'intro')) void loadAreaMap();
  }, [setup.tasks]);

  const onDone = useCallback(
    (s: AreaSessionState) => {
      const score = areaScore(s);
      const unlocked = setup.lesson
        ? finishLesson(AREA_COURSE_ID, setup.lesson.id, { ...score, newItems: solidNewAreas(s, setup.lesson.ids) }, null)
        : finishPractice(AREA_COURSE_ID, s.answers.length, null);
      setDone({ state: s, before, after: useProgress.getState().root, unlocked });
    },
    [before, finishLesson, finishPractice, setup.lesson],
  );

  if (!setup.tasks.length) {
    return (
      <main className="session-done empty-state">
        <p>{t('ac.practiceEmpty')}</p>
        <div className="actions">
          <Button variant="primary" onClick={back}>
            {t('common.back')}
          </Button>
        </div>
      </main>
    );
  }

  if (done) {
    const nextLesson = nextAreaLesson(done.after.courses[AREA_COURSE_ID]);
    const wrong = [...new Set(done.state.answers.filter((a) => a.result === 'W').map((a) => a.itemId))];
    const actions: ResultAction[] = [
      ...(nextLesson && setup.lesson ? [{ label: t('home.continue'), onClick: () => navigate(`/areacodes/lesson/${nextLesson.id}`, { replace: true }) }] : []),
      ...(!setup.lesson ? [{ label: t('complete.practiceAgain'), onClick: () => navigate(`/areacodes/practice${params.toString() ? `?${params.toString()}` : ''}`, { replace: true }) }] : []),
      ...(wrong.length ? [{ label: t('mistakes.practise'), onClick: () => navigate(`/areacodes/practice?ids=${wrong.join(',')}`, { replace: true }) }] : []),
      { label: t('ac.backToCourse'), onClick: back, variant: 'ghost' as const },
    ];
    return (
      <main className="session-done">
        <AreaResult lesson={setup.lesson} done={done} wrong={wrong} actions={actions} />
      </main>
    );
  }

  return <AreaRunner tasks={setup.tasks} lesson={setup.lesson} onDone={onDone} onQuit={back} />;
}

function AreaRunner({ tasks, lesson, onDone, onQuit }: { tasks: AreaTask[]; lesson?: AreaLesson; onDone: (s: AreaSessionState) => void; onQuit: () => void }) {
  const t = useT();
  const record = useProgress((s) => s.answer);
  const intro = useProgress((s) => s.intro);
  const [state, setState] = useState(() => startAreaSession(tasks));
  const [input, setInput] = useState('');
  const [quitOpen, setQuitOpen] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const quitRef = useRef(quitOpen);
  quitRef.current = quitOpen;
  const task = state.tasks[state.index];
  const leave = useBackGuard(state.phase !== 'done', () => setQuitOpen(true));
  useScrollTop(task?.key);
  const sessionRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  useSheetSpace(sessionRef, sheetRef, state.phase === 'feedback');
  const newIds = useMemo(() => new Set(lesson?.ids ?? []), [lesson]);

  const submit = useCallback(
    (e?: FormEvent, picked?: string) => {
      e?.preventDefault();
      const s = stateRef.current;
      const tk = s.tasks[s.index];
      if (!tk || tk.kind === 'intro' || s.phase !== 'answer') return;
      const items = useProgress.getState().root.courses[AREA_COURSE_ID]?.items ?? {};
      const met = (id: string) => (items[id]?.box ?? 0) >= 1 || items[id]?.intro != null;
      const after = answerArea(s, picked ?? input, met);
      if (after === s) return;
      if (after.phase === 'feedback') {
        const a = after.answers[after.answers.length - 1];
        record(AREA_COURSE_ID, {
          itemId: a.itemId,
          result: a.result,
          // new codes of a lesson are settled at its end; elsewhere the first answer counts;
          // codes never learned (practice "all codes") stay unlearned: their card comes in the lesson
          applySrs: !s.first[a.itemId] && !newIds.has(a.itemId) && met(a.itemId),
        });
      }
      setState(after);
    },
    [input, newIds, record],
  );

  const next = useCallback(() => {
    const s = stateRef.current;
    const tk = s.tasks[s.index];
    if (tk?.kind === 'intro') intro(AREA_COURSE_ID, tk.itemId);
    else if (s.phase !== 'feedback') return;
    const after = nextArea(s);
    setInput('');
    setState(after);
    if (after.phase === 'done') onDone(after);
  }, [intro, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (quitRef.current || isTyping(e.target)) return;
      const s = stateRef.current;
      const tk = s.tasks[s.index];
      if (!tk) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setQuitOpen(true);
      } else if (e.key === 'Enter' && !e.repeat && !ownsEnter(e.target) && (tk.kind === 'intro' || s.phase === 'feedback')) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next]);

  if (!task) return null;
  const graded = state.answers.length;
  const total = state.plannedGraded + state.reasked.length;
  const feedback = state.phase === 'feedback';
  const last = feedback ? state.answers[state.answers.length - 1] : undefined;
  const target = AREA_BY_ID.get(task.itemId)!;
  const askCode = task.kind === 'toCode' || task.kind === 'fromMap';
  const targetRegions = [...regionsOf(target.code)];
  // Map marks: the asked area (marked question), and after the answer the right area(s) and a wrong click.
  const mapMarks: Record<string, Mark> = {};
  if (task.kind === 'fromMap' && !feedback) for (const r of targetRegions) mapMarks[r] = 'target';
  if (!feedback && state.near?.region) mapMarks[state.near.region] = 'selected';
  if (feedback) {
    for (const r of targetRegions) mapMarks[r] = 'correct';
    if (task.kind === 'onMap' && last?.result === 'W') mapMarks[last.input] = 'wrong';
  }

  return (
    <div className="session" ref={sessionRef}>
      <header className="session-bar">
        <h1 className="sr-only">{t('ac.title')}</h1>
        <button type="button" className="icon-btn" aria-label={t(lesson ? 'session.quit.lesson.title' : 'session.quit.practice.title')} onClick={() => setQuitOpen(true)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        <div className="session-progress" role="progressbar" aria-label={t('session.progress')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={graded}>
          <div className="session-progress-fill" style={{ width: `${total ? (graded / total) * 100 : 0}%` }} />
        </div>
        <span className="session-count tabular">
          {graded} / {state.plannedGraded}
          {state.reasked.length > 0 && <span className="muted"> +{state.reasked.length}</span>}
        </span>
      </header>

      <main className="session-main" key={task.key}>
        {task.kind === 'intro' ? (
          <>
            <AreaCard itemId={task.itemId} eyebrow={t('ac.introEyebrow')} />
            <div className="session-actions">
              <Button variant="primary" block onClick={next} autoFocus>
                {t('session.continue')}
                <kbd aria-hidden="true">{t('session.enterHint')}</kbd>
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="task-prompt">{t(PROMPT[task.kind])}</p>
            {/* The question shows only the code, the place or the area – never the Merkspruch. */}
            {task.kind === 'onMap' && (
              <>
                <div className="ac-question ac-question-small">
                  <span className="ac-question-code tabular">{target.code}</span>
                </div>
                <div className="task-map">
                  <AreaMapView
                    marks={mapMarks}
                    onPick={feedback ? undefined : (id) => submit(undefined, id)}
                    title={
                      <>
                        {t('ac.askOnMap')} <strong className="tabular">{target.code}</strong>
                      </>
                    }
                  />
                </div>
                {state.near && <NearHint near={state.near} picked />}
              </>
            )}
            {task.kind === 'fromMap' && (
              <div className="task-map">
                <AreaMapView marks={mapMarks} focus={targetRegions} title={t('ac.askFromMap')} />
              </div>
            )}
            {(task.kind === 'toPlace' || task.kind === 'toCode') && (
              <div className="ac-question">
                {askCode ? (
                  <span className="ac-question-place">
                    {target.place}
                    {codesOfPlace(target.place).length > 1 && <span className="ac-question-hint">{t('ac.oneOf', { n: codesOfPlace(target.place).length })}</span>}
                  </span>
                ) : (
                  <span className="ac-question-code tabular">{target.code}</span>
                )}
              </div>
            )}
            {task.kind !== 'onMap' && (
              <form className="answer" onSubmit={submit}>
                <input
                  className={`answer-input${feedback ? (last?.result === 'C' ? ' is-correct' : ' is-wrong') : ''}`}
                  value={input}
                  onChange={(e) => !feedback && setInput(e.target.value)}
                  readOnly={feedback}
                  placeholder={askCode ? t('ac.codePlaceholder') : t('ac.placePlaceholder')}
                  aria-label={askCode ? t('ac.codePlaceholder') : t('ac.placePlaceholder')}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="go"
                  inputMode={askCode ? 'numeric' : 'text'}
                  maxLength={askCode ? 6 : 80}
                  autoFocus={task.kind !== 'fromMap' || !coarsePointer}
                />
                {state.near && <NearHint near={state.near} picked={false} />}
                {state.ambiguous && (
                  <p className="ac-ambiguous" role="status">
                    {t('ac.ambiguous', { city: state.ambiguous })}
                  </p>
                )}
                {!feedback && (
                  <div className="session-actions">
                    <Button variant="primary" block type="submit" disabled={!input.trim()}>
                      {t('ac.check')}
                    </Button>
                  </div>
                )}
              </form>
            )}

            <div className={`session-sheet${last ? ` is-open is-${last.result === 'C' ? 'correct' : 'wrong'}` : ''}`} ref={sheetRef}>
              <div className="session-response" aria-live="polite">
                {last && <Feedback answer={last} picked={task.kind === 'onMap'} />}
              </div>
              {last && (
                <div className="session-actions">
                  <Button variant="primary" block onClick={next} autoFocus>
                    {t('session.continue')}
                    <kbd aria-hidden="true">{t('session.enterHint')}</kbd>
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <QuitDialog kind={lesson ? 'lesson' : 'practice'} open={quitOpen} onStay={() => setQuitOpen(false)} onQuit={() => leave(onQuit)} />
    </div>
  );
}

/** Map answer in the right state but another area: a hint, then another try. */
function NearHint({ near, picked }: { near: NonNullable<AreaSessionState['near']>; picked: boolean }) {
  const t = useT();
  const text = near.part
    ? t('ac.nearPart', { code: near.code })
    : picked
      ? t('ac.nearPicked', { code: near.code, place: near.place })
      : t('ac.nearTyped', { code: near.code, place: near.place });
  return (
    <p className="ac-ambiguous" role="status">
      {text}
    </p>
  );
}

/** After an answer: code and place, other codes of the place and – only now – the Merkspruch. */
function Feedback({ answer, picked }: { answer: AreaAnswer; picked: boolean }) {
  const t = useT();
  const a = AREA_BY_ID.get(answer.itemId)!;
  const correct = answer.result === 'C';
  const other = answer.check.verdict === 'wrong' ? answer.check.other : undefined;
  return (
    <div className={`ac-feedback${correct ? ' is-correct' : ' is-wrong'}`}>
      <p className="feedback-title">
        <span className="fb-icon" aria-hidden="true">
          <ToneIcon tone={correct ? 'correct' : 'wrong'} />
        </span>
        {correct ? t('ac.right') : t('ac.wrong')}
      </p>
      <div className="ac-feedback-main">
        <CodeWithLetters code={a.code} size="m" />
        <span className="ac-feedback-place">{a.place}</span>
      </div>
      {answer.check.verdict === 'right' && answer.check.typo && (
        <p className="ac-spelling" role="status">
          {t('ac.spelling', { place: a.place })}
        </p>
      )}
      {other && (
        <p className="muted small">
          {picked ? t('ac.youPicked', { codes: codesOfRegion(answer.input).join(', '), place: other.place }) : t('ac.youTyped', { code: other.code, place: other.place })}
        </p>
      )}
      <SamePlace itemId={a.id} />
      <MnemonicEditor itemId={a.id} />
    </div>
  );
}

function AreaResult({ lesson, done, wrong, actions }: { lesson?: AreaLesson; done: Done; wrong: string[]; actions: ResultAction[] }) {
  const t = useT();
  const score = areaScore(done.state);
  const xp = done.after.profile.xp - done.before.profile.xp;
  const levelAfter = levelFromXp(done.after.profile.xp);
  return (
    <div className="complete">
      <h1 className="complete-title">{lesson ? t('complete.lesson') : t('complete.practice')}</h1>
      <p className="muted">
        {t('ac.title')}
        {lesson && ` · ${t('learn.lesson', { n: lesson.number })} · ${t('ac.lessonTitle', { from: lesson.from, to: lesson.to })}`}
      </p>
      <p className="complete-score tabular">{t('complete.correct', { c: score.correct, t: score.total })}</p>
      <ul className="complete-facts">
        {xp > 0 && <li className="accent tabular">{t('complete.xp', { n: xp })}</li>}
        {levelAfter > levelFromXp(done.before.profile.xp) && <li className="accent">{t('complete.levelUp', { n: levelAfter })}</li>}
      </ul>
      {wrong.length > 0 && (
        <section className="complete-block">
          <h2 className="card-label">{t('ac.mistakes')}</h2>
          <ul className="tempo-slow">
            {wrong.map((id) => {
              const a = AREA_BY_ID.get(id)!;
              return (
                <li key={id}>
                  <span className="native tabular">{a.code}</span>
                  <span className="muted">{a.place}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <RewardsList before={done.before} after={done.after} />
      <UnlockedList ids={done.unlocked} />
      <ResultActions actions={actions} />
    </div>
  );
}
