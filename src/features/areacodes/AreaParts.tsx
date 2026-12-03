import { AREA_BY_ID, AREA_COURSE_ID, codeLetters, codesOfPlace, DIGIT_LETTERS, regionsOf } from '../../domain/areaCodes';
import { AreaMapView } from './AreaMap';
import { useT } from '../../i18n';
import { NoteEditor } from '../notes/NoteParts';

/** 0 = O, 1 = A … 9 = N. */
export function DigitLegend() {
  const t = useT();
  return (
    <div className="ac-digits" aria-label={t('ac.digits')}>
      {Array.from(DIGIT_LETTERS, (l, d) => (
        <span key={d} className="ac-digit">
          <span className="ac-digit-num tabular">{d}</span>
          <span className="ac-digit-letter">{l}</span>
        </span>
      ))}
    </div>
  );
}

/** The code with its letters under each digit. */
export function CodeWithLetters({ code, size = 'l' }: { code: string; size?: 'l' | 'm' }) {
  const letters = codeLetters(code);
  return (
    <span className={`ac-code ac-code-${size}`}>
      {Array.from(code, (d, i) => (
        <span key={i} className="ac-code-col">
          <span className="ac-code-digit tabular">{d}</span>
          <span className="ac-code-letter">{letters[i]}</span>
        </span>
      ))}
    </span>
  );
}

/** Other codes of the same place (overlays), if any. */
export function SamePlace({ itemId }: { itemId: string }) {
  const t = useT();
  const a = AREA_BY_ID.get(itemId)!;
  const all = codesOfPlace(a.place);
  if (all.length < 2) return null;
  return <p className="muted small ac-same">{t('ac.allCodes', { place: a.place, codes: all.join(', ') })}</p>;
}

export function MnemonicEditor({ itemId, invite = 'plain' }: { itemId: string; invite?: 'plain' | 'none' }) {
  const t = useT();
  return <NoteEditor courseId={AREA_COURSE_ID} itemId={itemId} invite={invite} labels={{ title: t('ac.note'), add: t('ac.noteAdd') }} />;
}

/** Small map with the area of a code marked (USA and Canada only). */
export function CodeMiniMap({ code, className = 'map-intro' }: { code: string; className?: string }) {
  const regions = regionsOf(code);
  if (!regions.length) return null;
  return <AreaMapView marks={Object.fromEntries(regions.map((r) => [r, 'target' as const]))} focus={[...regions]} minFrame={0.06} zoomable={false} className={className} />;
}

/** Learning card: code, letters, place, other codes, its area on the map and the Merkspruch (editable). */
export function AreaCard({ itemId, eyebrow }: { itemId: string; eyebrow?: string }) {
  const a = AREA_BY_ID.get(itemId)!;
  return (
    <div className="ac-card">
      {eyebrow && <span className="ac-eyebrow">{eyebrow}</span>}
      <CodeWithLetters code={a.code} />
      <p className="ac-place">{a.place}</p>
      <SamePlace itemId={itemId} />
      <CodeMiniMap code={a.code} />
      <MnemonicEditor itemId={itemId} />
    </div>
  );
}
