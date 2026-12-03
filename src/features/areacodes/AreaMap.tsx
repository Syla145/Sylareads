import { useEffect, useState } from 'react';
import type { CourseIndex } from '../../domain/courseIndex';
import type { CourseMap } from '../../domain/types';
import { useT } from '../../i18n';
import { MapView, type Mark } from '../map/MapView';

/**
 * Map of the area code regions of the USA and Canada. The map file is large
 * (all regions), so it is loaded once, on first use.
 */

let loading: Promise<CourseIndex> | null = null;
let loaded: CourseIndex | null = null;

/** MapView needs a course index; this one only knows the regions (labelled with their original code). */
function toIndex(map: CourseMap): CourseIndex {
  const byId = new Map(map.shapes.map((s) => [s.id, { id: s.id, native: s.id.slice(4), translit: s.id.slice(4) }]));
  return { map, mapShapes: new Map(map.shapes.map((s) => [s.id, s])), byId, content: { id: 'en' } } as unknown as CourseIndex;
}

export function loadAreaMap(): Promise<CourseIndex> {
  loading ??= import('../../content/areacodes/map.json').then((m) => (loaded = toIndex(m.default as unknown as CourseMap)));
  return loading;
}

export function useAreaMap(): CourseIndex | null {
  const [index, setIndex] = useState<CourseIndex | null>(loaded);
  useEffect(() => {
    if (index) return;
    let live = true;
    loadAreaMap().then((i) => live && setIndex(i));
    return () => {
      live = false;
    };
  }, [index]);
  return index;
}

interface Props {
  marks?: Record<string, Mark>;
  onPick?: (regionId: string) => void;
  focus?: string[];
  minFrame?: number;
  labels?: boolean;
  zoomable?: boolean;
  className?: string;
  nameAreas?: boolean;
}

/** The area code map, or a quiet placeholder while it loads. */
export function AreaMapView({ marks, onPick, focus, minFrame = 0.05, labels = false, zoomable = true, className = '', nameAreas = false }: Props) {
  const t = useT();
  const index = useAreaMap();
  if (!index) return <div className={`ac-map-loading ${className}`} aria-busy="true" aria-label={t('ac.mapLoading')} />;
  return (
    <MapView
      index={index}
      label={t('ac.mapLabel')}
      marks={marks}
      labels={labels ? 'latin' : 'none'}
      onPick={onPick}
      focus={focus}
      minFrame={minFrame}
      zoomable={zoomable}
      maxZoom={80}
      className={`ac-map ${className}`}
      nameAreas={nameAreas}
    />
  );
}
