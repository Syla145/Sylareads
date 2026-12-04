import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { CourseIndex } from '../../domain/courseIndex';
import type { CourseMap } from '../../domain/types';
import { useLang, useT } from '../../i18n';
import { MapView, type MapPoint, type Mark } from '../map/MapView';

/**
 * Map of the area code regions of the USA and Canada, with states/provinces
 * and the cities of the course as optional layers, and a full-screen view.
 * The map file is large (all regions), so it is loaded once, on first use.
 */

interface AreaMapData {
  index: CourseIndex;
  cities: MapPoint[];
}

let loading: Promise<AreaMapData> | null = null;
let loaded: AreaMapData | null = null;

/** MapView needs a course index; this one only knows the regions (labelled with their original code). */
function toIndex(map: CourseMap): CourseIndex {
  const byId = new Map(map.shapes.map((s) => [s.id, { id: s.id, native: s.id.slice(4), translit: s.id.slice(4) }]));
  return { map, mapShapes: new Map(map.shapes.map((s) => [s.id, s])), byId, content: { id: 'en' } } as unknown as CourseIndex;
}

export function loadAreaMap(): Promise<AreaMapData> {
  loading ??= Promise.all([import('../../content/areacodes/map.json'), import('../../content/areacodes/cities.json')]).then(([m, c]) => {
    const cities = (c.default as { place: string; x: number; y: number; pop: number }[]).map((p) => ({
      id: p.place,
      label: p.place.replace(/, [A-Z]{2}$/, ''),
      x: p.x,
      y: p.y,
      rank: p.pop,
    }));
    loaded = { index: toIndex(m.default as unknown as CourseMap), cities };
    return loaded;
  });
  return loading;
}

function useAreaMap(): AreaMapData | null {
  const [data, setData] = useState<AreaMapData | null>(loaded);
  useEffect(() => {
    if (data) return;
    let live = true;
    loadAreaMap().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [data]);
  return data;
}

// ---------------------------------------------------------------- layers

export interface Layers {
  codes: boolean;
  states: boolean;
  cities: boolean;
}
type Context = 'explore' | 'task' | 'mini';
const DEFAULTS: Record<Context, Layers> = {
  explore: { codes: true, states: true, cities: true },
  // the codes are the answer in a task: never shown there
  task: { codes: false, states: true, cities: false },
  mini: { codes: false, states: true, cities: true },
};

/** Layer choice per context, remembered in this browser. */
function useLayers(context: Context): [Layers, (l: Layers) => void] {
  const key = `sylareads.areacodes.layers.${context}`;
  const [layers, setLayers] = useState<Layers>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Layers> | null;
      return { ...DEFAULTS[context], ...(v ?? {}), ...(context === 'task' ? { codes: false } : {}) };
    } catch {
      return DEFAULTS[context];
    }
  });
  const set = (l: Layers) => {
    setLayers(l);
    try {
      localStorage.setItem(key, JSON.stringify(l));
    } catch {
      /* storage unavailable: keep it for this visit */
    }
  };
  return [layers, set];
}

const GROUP_NAMES: Record<string, { de: string; en: string }> = {
  'acs:NS': { de: 'NS/PE', en: 'NS/PE' },
  'acs:NT': { de: 'Nordkanada', en: 'N. Canada' },
};

function LayerToggles({ layers, onChange, codes }: { layers: Layers; onChange: (l: Layers) => void; codes: boolean }) {
  const t = useT();
  const items: [keyof Layers, string][] = [...(codes ? [['codes', t('ac.layerCodes')] as [keyof Layers, string]] : []), ['states', t('ac.layerStates')], ['cities', t('ac.layerCities')]];
  return (
    <div className="ac-layers" role="group" aria-label={t('ac.layers')}>
      {items.map(([k, label]) => (
        <button key={k} type="button" className={`toggle${layers[k] ? ' is-on' : ''}`} aria-pressed={layers[k]} onClick={() => onChange({ ...layers, [k]: !layers[k] })}>
          {label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- view

interface Props {
  marks?: Record<string, Mark>;
  onPick?: (regionId: string) => void;
  focus?: string[];
  minFrame?: number;
  /** explore: all layers, codes switchable; task: codes never shown; mini: small, fixed view. */
  context?: Context;
  className?: string;
  nameAreas?: boolean;
  /** Shown at the top of the full-screen view (e.g. the asked code). */
  title?: ReactNode;
}

/** The area code map, or a quiet placeholder while it loads. */
export function AreaMapView({ marks, onPick, focus, minFrame = 0.05, context = 'task', className = '', nameAreas = false, title }: Props) {
  const t = useT();
  const data = useAreaMap();
  const [layers, setLayers] = useLayers(context);
  const [full, setFull] = useState(false);
  const lang = useLang();
  const groupLabel = useCallback((id: string) => GROUP_NAMES[id]?.[lang] ?? id.slice(4), [lang]);
  const mini = context === 'mini';
  const narrow = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 640px)').matches;
  if (!data) return <div className={`ac-map-loading ${className}`} aria-busy="true" aria-label={t('ac.mapLoading')} />;

  const view = (inFull: boolean) => (
    <MapView
      index={data.index}
      label={t('ac.mapLabel')}
      marks={marks}
      labels={layers.codes && context !== 'task' ? 'latin' : 'none'}
      onPick={
        onPick &&
        ((id) => {
          // tasks: the answer shows below the map, so full screen closes; exploring stays in it
          if (inFull && context === 'task') setFull(false);
          onPick(id);
        })
      }
      focus={focus}
      minFrame={minFrame}
      zoomable={!mini}
      maxZoom={80}
      className={inFull ? 'ac-map ac-map-full' : `ac-map ${className}`}
      nameAreas={nameAreas}
      groupLabel={layers.states ? groupLabel : undefined}
      points={layers.cities ? data.cities : undefined}
      // small screens, exploring: cities only once zoomed in, so the overview stays readable
      pointsMinZoom={context === 'explore' && narrow ? 2.5 : 1}
      controls={
        !mini &&
        !inFull && (
          <button type="button" className="map-zoom-btn" aria-label={t('ac.fullscreen')} title={t('ac.fullscreen')} onClick={() => setFull(true)}>
            ⛶
          </button>
        )
      }
    />
  );

  if (mini) return view(false);
  return (
    <div className="ac-map-wrap">
      <LayerToggles layers={layers} onChange={setLayers} codes={context !== 'task'} />
      {view(false)}
      {full && (
        <FullScreen onClose={() => setFull(false)} title={title}>
          <LayerToggles layers={layers} onChange={setLayers} codes={context !== 'task'} />
          {view(true)}
        </FullScreen>
      )}
    </div>
  );
}

/** The map over the whole screen: real full screen where the browser allows it, otherwise a fixed layer. */
function FullScreen({ children, onClose, title }: { children: ReactNode; onClose: () => void; title?: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const el = ref.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (el?.requestFullscreen && document.fullscreenEnabled) el.requestFullscreen().catch(() => {});
    // Esc closes the map only (not the lesson): handled before anything else on the page
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      closeRef.current();
    };
    const onFs = () => {
      if (!document.fullscreenElement) closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('fullscreenchange', onFs);
    el?.focus();
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('fullscreenchange', onFs);
      document.body.style.overflow = prevOverflow;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  return createPortal(
    <div ref={ref} className="ac-fullscreen" role="dialog" aria-modal="true" aria-label={t('ac.mapLabel')} tabIndex={-1}>
      <div className="ac-fullscreen-bar">
        <div className="ac-fullscreen-title">{title}</div>
        <button type="button" className="icon-btn" aria-label={t('ac.fullscreenClose')} onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {children}
    </div>,
    document.body,
  );
}
