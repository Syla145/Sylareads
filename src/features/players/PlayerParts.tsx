import { emojiOf, titleOf } from '../../domain/rewards';
import '../level/frames.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { COURSES } from '../../content/registry';
import { activityOf, cleanName, effectiveShare, NAME_MAX, nameProblem, pseudonym, type Activity, type NameProblem, type PlayerCard as Card } from '../../domain/presence';
import { SCRIPTS_COURSE_ID } from '../../domain/scriptCourse';
import { useLang, useT } from '../../i18n';
import { useProgress } from '../../store/progressStore';
import { STRIP_LIMIT, usePresence, watchPlayers } from '../../sync/presenceStore';
import { useSync } from '../../sync/syncStore';
import { Button, Card as Panel, ProgressBar } from '../../ui/primitives';
import { FlameIcon } from '../../ui/TopBar';
import './players.css';

const AVATAR_COLORS = ['var(--state-learning)', 'var(--state-familiar)', 'var(--state-mastered)', 'var(--state-expert)', 'var(--accent)', 'var(--error)'];

function hash(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Round avatar: the chosen emoji (or the first letter), in the chosen frame. */
export function Avatar({ uid, name, size = 'm', emoji, frame }: { uid: string; name: string; size?: 's' | 'm' | 'l'; emoji?: number; frame?: number }) {
  const initial = [...name][0]?.toUpperCase() ?? '?';
  const face = (
    <span
      className={`player-avatar is-${size}${emoji ? ' is-emoji' : ''}`}
      style={{ ['--avatar' as string]: AVATAR_COLORS[hash(uid) % AVATAR_COLORS.length] }}
      aria-hidden="true"
    >
      {emoji ? emojiOf(emoji) : initial}
    </span>
  );
  if (!frame) return face;
  return (
    <span className={`look-ring frame-${frame} is-${size}`} aria-hidden="true">
      {face}
    </span>
  );
}

/** "gerade aktiv", "vor 12 Min.", "vor 3 Std.", "gestern", "vor 4 Tagen". */
function useSeenText() {
  const t = useT();
  return (seen: number, now: number) => {
    const ago = Math.max(0, now - seen);
    const act = activityOf(seen, now);
    if (act === 'now') return t('who.seenNow');
    if (ago < 3600_000) return t('who.seenMin', { n: Math.max(1, Math.round(ago / 60_000)) });
    if (act === 'today') return t('who.seenHours', { n: Math.max(1, Math.floor(ago / 3600_000)) });
    const days = Math.max(1, Math.round((startOfDay(now) - startOfDay(seen)) / 86_400_000));
    return days === 1 ? t('who.seenYesterday') : t('who.seenDays', { n: days });
  };
}

const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(12, 0, 0, 0);
  return d.getTime();
};

function useCourseName() {
  const t = useT();
  const lang = useLang();
  return (id: string) => (id === SCRIPTS_COURSE_ID ? t('scripts.title') : id === 'areacodes' ? t('ac.title') : (COURSES.find((c) => c.id === id)?.name[lang] ?? id));
}

/** One player: who, when, what they learn and how far. */
export function PlayerCard({ card, me, now }: { card: Card; me: boolean; now: number }) {
  const t = useT();
  const lang = useLang();
  const seenText = useSeenText();
  const courseName = useCourseName();
  const act = activityOf(card.seen, now);
  const main = card.courses[card.course] ? card.course : (Object.keys(card.courses)[0] ?? '');
  const c = card.courses[main];
  const others = Object.entries(card.courses).filter(([id]) => id !== main);
  return (
    <article className={`player-card${me ? ' is-me' : ''}${card.frame ? ` has-frame frame-${card.frame}` : ''}`}>
      <header className="player-head">
        <Avatar uid={card.uid} name={card.name} emoji={card.emoji} frame={card.frame} />
        <span className="player-who">
          <span className="player-name-line">
            <span className="player-name">{card.name}</span>
            {me && <span className="badge badge-accent">{t('who.you')}</span>}
          </span>
          {card.title && titleOf(card.title) && <span className="player-title">{titleOf(card.title)!.name[lang]}</span>}
          <span className={`player-seen${act === 'now' ? ' is-now' : ''}`}>
            {act === 'now' && <span className="player-dot" aria-hidden="true" />}
            {seenText(card.seen, now)}
          </span>
        </span>
      </header>
      {c ? (
        <div className="player-course">
          <p className="player-course-line">
            <span className="muted">{t('who.learns')}</span> <strong>{courseName(main)}</strong>
            <span className="player-pct tabular">{c.m} %</span>
          </p>
          <ProgressBar value={c.m / 100} size="sm" label={`${courseName(main)} ${c.m} %`} />
          <p className="muted small">
            {t('who.lessons', { n: c.l, total: c.lt })}
            {c.ct ? ` · ${t('who.cities', { n: c.c ?? 0, total: c.ct })}` : ''}
          </p>
        </div>
      ) : (
        <p className="muted small">{t('who.noCourse')}</p>
      )}
      <footer className="player-foot">
        <span className={`chip chip-streak${card.streak > 0 ? ' is-on' : ''}`} title={t('who.streakTitle', { n: card.streak })}>
          <FlameIcon />
          {card.streak}
        </span>
        <span className="chip">{t('who.level', { n: card.level })}</span>
        {others.map(([id, o]) => (
          <span key={id} className="chip player-other">
            {courseName(id)} <span className="tabular">{o.m} %</span>
          </span>
        ))}
      </footer>
    </article>
  );
}

/** Loads the list while mounted; returns the cards and a clock that ticks with each refresh. */
export function usePlayers(limit = STRIP_LIMIT) {
  const signedIn = useSync((s) => !!s.user);
  const { cards, status, loadedAt, loadedLimit } = usePresence();
  useEffect(() => (signedIn ? watchPlayers(limit) : undefined), [signedIn, limit]);
  // The list may hold fewer cards than asked for when it was read for the home page.
  return { cards, status, now: loadedAt ?? Date.now(), signedIn, more: loadedLimit > 0 && cards.length >= loadedLimit };
}

export const groupOf = (card: Card, now: number): Activity => activityOf(card.seen, now) ?? 'week';

/** Opt-in for the own card: consent, display name, switch. Shown in the profile and on the list page. */
export function ShareCard({ withLink = false }: { withLink?: boolean }) {
  const t = useT();
  const user = useSync((s) => s.user);
  const status = useSync((s) => s.status);
  const stored = useProgress((s) => s.root.profile.share);
  const share = effectiveShare(stored);
  const setShare = useProgress((s) => s.setShare);
  const suggestion = user ? pseudonym(user.uid) : '';
  const [name, setName] = useState(share.name || suggestion);
  const [problem, setProblem] = useState<NameProblem | null>(null);
  useEffect(() => setName(share.name || suggestion), [share.name, suggestion]);
  if (status === 'unconfigured') return null;

  const on = share.on;
  const clean = cleanName(name);
  const check = () => {
    const p = nameProblem(clean);
    setProblem(p);
    return !p;
  };
  const toggle = () => {
    if (!on && !check()) return;
    setShare(!on, on ? share.name || clean : clean);
  };
  const save = () => {
    if (check()) setShare(on, clean);
  };

  return (
    <Panel className="share-card">
      <h2 className="card-label">{t('who.share.title')}</h2>
      <p className="muted small">{t('who.share.intro')}</p>
      {user ? (
        <>
          <label className="share-name">
            <span className="small">{t('who.share.name')}</span>
            <span className="share-name-row">
              <input
                className="text-input"
                value={name}
                maxLength={NAME_MAX + 8}
                autoComplete="off"
                aria-invalid={!!problem}
                onChange={(e) => {
                  setName(e.target.value);
                  setProblem(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && on && save()}
              />
              {on && clean !== share.name && clean && <Button onClick={save}>{t('who.share.save')}</Button>}
            </span>
            <span className="muted small">{t('who.share.nameHint')}</span>
          </label>
          {problem && (
            <p className="notice notice-error" role="alert">
              {t(`who.share.problem.${problem}`)}
            </p>
          )}
          <label className="switch share-switch">
            <input type="checkbox" role="switch" checked={on} onChange={toggle} />
            <span className="switch-track" aria-hidden="true" />
            <span>{t('who.share.toggle')}</span>
          </label>
          <p className={`small share-state${on ? ' is-on' : ''}`} role="status">
            {on ? t('who.share.on') : t('who.share.off')}
            {withLink && (
              <>
                {' '}
                <Link to="/players">{t('who.share.toList')}</Link>
              </>
            )}
          </p>
        </>
      ) : (
        <p className="notice">{t('who.share.signIn')}</p>
      )}
    </Panel>
  );
}
