import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { CourseIndex } from '../../domain/courseIndex';
import type { MapLabels } from '../../domain/progress';
import type { MapShape, PlaceItem } from '../../domain/types';

export type Mark = 'target' | 'correct' | 'wrong' | 'selected';

interface Props {
  index: CourseIndex;
  /** Accessible name of the map. */
  label: string;
  marks?: Record<string, Mark>;
  labels?: MapLabels;
  /** Areas that must never be labelled (the place a task asks for). */
  hideLabels?: Set<string>;
  /** Makes areas clickable. */
  onPick?: (id: string) => void;
  /** Zoom and pan with wheel, drag, pinch and buttons. */
  zoomable?: boolean;
  /** Areas to frame at the start (with surrounding context). */
  focus?: string[];
  /** Smallest framed width as a share of the whole map (context around small areas). */
  minFrame?: number;
  className?: string;
  /** Areas are named for screen readers (explore map; never in a quiz). */
  nameAreas?: boolean;
  /** Strongest zoom (default 10); large maps with tiny areas need more. */
  maxZoom?: number;
  /** Text for the label of a parent area (state, province); none = no group labels. */
  groupLabel?: (groupId: string) => string | null;
  /** Points (e.g. cities) in map units; larger `rank` gets its label first. */
  points?: MapPoint[];
  /** Extra buttons next to + / − (e.g. full screen). */
  controls?: ReactNode;
  /** Points appear only from this zoom on (small screens: less clutter in the overview). */
  pointsMinZoom?: number;
}

export interface MapPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  rank: number;
}

type Box = { x: number; y: number; w: number; h: number };

const MIN_ZOOM = 1;
const CLICK_SLOP = 6;

/**
 * Course map drawn from pre-projected SVG paths. Areas are tinted by their
 * parent group (division); borders of groups are drawn stronger. Labels follow
 * the chosen script and only appear where they fit at the current zoom.
 */
export function MapView({ index, label, marks = {}, labels = 'none', hideLabels, onPick, zoomable = false, focus, minFrame = 0.38, className = '', nameAreas = false, maxZoom = 10, groupLabel, points, controls, pointsMinZoom = 1 }: Props) {
  const map = index.map!;
  const full: Box = useMemo(() => ({ x: 0, y: 0, w: map.width, h: map.height }), [map]);
  const initial = useMemo(() => frameFor(map.width, map.height, full, (focus ?? []).map((id) => index.mapShapes.get(id)).filter(Boolean) as MapShape[], minFrame), [focus, full, index, map, minFrame]);
  const [vb, setVb] = useState<Box>(initial);
  const svgRef = useRef<SVGSVGElement>(null);
  const [px, setPx] = useState(0); // rendered width in CSS pixels
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const pinch = useRef<{ dist: number; box: Box; mid: { x: number; y: number } } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  // Re-frame when the task changes.
  useEffect(() => setVb(initial), [initial]);

  useLayoutEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const update = () => setPx(el.getBoundingClientRect().width);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const groupIndex = useMemo(() => new Map(map.groups.map((g, i) => [g.id, i])), [map]);
  const unitsPerPx = px ? vb.w / px : map.width / 600;

  const toMap = useCallback(
    (clientX: number, clientY: number) => {
      const r = svgRef.current!.getBoundingClientRect();
      // preserveAspectRatio="xMidYMid meet": the scale is the larger ratio
      const scale = Math.max(vb.w / r.width, vb.h / r.height);
      const offX = (r.width * scale - vb.w) / 2;
      const offY = (r.height * scale - vb.h) / 2;
      return { x: vb.x - offX + (clientX - r.left) * scale, y: vb.y - offY + (clientY - r.top) * scale };
    },
    [vb],
  );

  const clamp = useCallback(
    (b: Box): Box => {
      const w = Math.min(full.w, Math.max(full.w / maxZoom, b.w));
      const h = (w / b.w) * b.h;
      const x = Math.min(full.w - w * 0.25, Math.max(-w * 0.75, b.x));
      const y = Math.min(full.h - h * 0.25, Math.max(-h * 0.75, b.y));
      return { x, y, w, h };
    },
    [full, maxZoom],
  );

  const zoomAt = useCallback(
    (factor: number, at?: { x: number; y: number }) => {
      setVb((b) => {
        const c = at ?? { x: b.x + b.w / 2, y: b.y + b.h / 2 };
        const w = b.w / factor;
        const h = b.h / factor;
        if (w >= full.w / MIN_ZOOM) return fit(full, b);
        return clamp({ x: c.x - ((c.x - b.x) / b.w) * w, y: c.y - ((c.y - b.y) / b.h) * h, w, h });
      });
    },
    [clamp, full],
  );

  // Wheel zoom: a native listener (React's is passive), so the page does not scroll along.
  const wheelRef = useRef<(e: globalThis.WheelEvent) => void>(() => {});
  wheelRef.current = (e) => {
    if (!zoomable) return;
    e.preventDefault();
    const step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(Math.pow(1.0018, -step), toMap(e.clientX, e.clientY));
  };
  useEffect(() => {
    const el = svgRef.current;
    if (!el || !zoomable) return;
    const onWheel = (e: globalThis.WheelEvent) => wheelRef.current(e);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomable]);

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!zoomable) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) moved.current = 0;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), box: vb, mid: toMap((a.x + b.x) / 2, (a.y + b.y) / 2) };
    }
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!zoomable || !prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current += Math.abs(dx) + Math.abs(dy);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const factor = Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist;
      const { box, mid } = pinch.current;
      const w = box.w / factor;
      const h = box.h / factor;
      setVb(clamp({ x: mid.x - ((mid.x - box.x) / box.w) * w, y: mid.y - ((mid.y - box.y) / box.h) * h, w, h }));
      return;
    }
    if (moved.current > CLICK_SLOP) {
      if (!svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current?.setPointerCapture(e.pointerId);
      const r = svgRef.current!.getBoundingClientRect();
      const scale = Math.max(vb.w / r.width, vb.h / r.height);
      setVb((v) => clamp({ ...v, x: v.x - dx * scale, y: v.y - dy * scale }));
    }
  };

  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const pick = (id: string) => {
    if (!onPick || moved.current > CLICK_SLOP) return;
    onPick(id);
  };

  const onKey = (e: KeyboardEvent<SVGPathElement>, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onPick?.(id);
      return;
    }
    // Arrow keys jump to the nearest neighbour in that direction.
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = neighbour(map.shapes, id, dir);
    if (next) (svgRef.current?.querySelector(`[data-id="${CSS.escape(next)}"]`) as SVGPathElement | null)?.focus();
  };

  const zoom = vb.w ? full.w / vb.w : 1;
  const fontUnits = 11.5 * unitsPerPx;
  const stroke = (n: number) => n * unitsPerPx;

  // Labels that fit their area and do not run into a neighbour's label:
  // marked areas first, then the larger ones; then group labels (states) and
  // points (cities, the larger first), each only where there is room.
  const groupBoxes = useMemo(() => {
    const boxes = new Map<string, [number, number, number, number]>();
    for (const sh of map.shapes) {
      if (!sh.group) continue;
      const b = boxes.get(sh.group);
      boxes.set(sh.group, b ? [Math.min(b[0], sh.box[0]), Math.min(b[1], sh.box[1]), Math.max(b[2], sh.box[2]), Math.max(b[3], sh.box[3])] : [...sh.box]);
    }
    return boxes;
  }, [map]);

  const { shownLabels, shownGroups, shownPoints } = useMemo(() => {
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const hits = (r: { x0: number; y0: number; x1: number; y1: number }) => placed.some((p) => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0);
    // Group labels (states) first: they are few and orient the map. A label that does not fit
    // inside its group goes to its callout position (with a line), if it has one.
    const groups: { id: string; text: string; x: number; y: number; from?: [number, number] }[] = [];
    if (groupLabel) {
      const order = [...map.groups].sort((a, b) => {
        const ba = groupBoxes.get(a.id);
        const bb = groupBoxes.get(b.id);
        return (bb ? (bb[2] - bb[0]) * (bb[3] - bb[1]) : 0) - (ba ? (ba[2] - ba[0]) * (ba[3] - ba[1]) : 0);
      });
      for (const g of order) {
        const text = groupLabel(g.id);
        const box = groupBoxes.get(g.id);
        if (!text || !box) continue;
        const textPx = text.length * 9.5 + 4;
        const fits = (box[2] - box[0]) / unitsPerPx >= textPx * 1.05 && (box[3] - box[1]) / unitsPerPx >= 14;
        if (fits) {
          const cx = g.label[0] / unitsPerPx;
          const cy = g.label[1] / unitsPerPx;
          const r = { x0: cx - textPx / 2 - 2, y0: cy - 10, x1: cx + textPx / 2 + 2, y1: cy + 10 };
          if (!hits(r)) {
            placed.push(r);
            groups.push({ id: g.id, text, x: g.label[0], y: g.label[1] });
            continue;
          }
        }
        if (g.callout) {
          const cx = g.callout[0] / unitsPerPx;
          const cy = g.callout[1] / unitsPerPx;
          const r = { x0: cx - 2, y0: cy - 9, x1: cx + textPx + 2, y1: cy + 9 };
          if (hits(r)) continue;
          placed.push(r);
          groups.push({ id: g.id, text, x: g.callout[0], y: g.callout[1], from: [g.label[0], g.label[1]] });
        }
      }
    }
    const out: { s: MapShape; text: string }[] = [];
    if (labels !== 'none') {
      const cands = map.shapes
        .filter((s) => !hideLabels?.has(s.id))
        .map((s) => {
          const item = index.byId.get(s.id) as PlaceItem | undefined;
          const text = item ? (labels === 'native' ? item.native : item.translit) : '';
          const boxPx = (s.box[2] - s.box[0]) / unitsPerPx;
          const textPx = Array.from(text).length * (labels === 'native' ? 7.5 : 6.6);
          return { s, text, boxPx, textPx, marked: !!marks[s.id], size: (s.box[2] - s.box[0]) * (s.box[3] - s.box[1]) };
        })
        .filter((c) => c.text && (c.marked || c.boxPx >= c.textPx * 0.85))
        .sort((a, b) => Number(b.marked) - Number(a.marked) || b.size - a.size);
      for (const c of cands) {
        const cx = c.s.label[0] / unitsPerPx;
        const cy = c.s.label[1] / unitsPerPx;
        const r = { x0: cx - c.textPx / 2 - 2, y0: cy - 9, x1: cx + c.textPx / 2 + 2, y1: cy + 9 };
        if (!c.marked && hits(r)) continue;
        placed.push(r);
        out.push({ s: c.s, text: c.text });
      }
    }
    const pts: { p: MapPoint; label: boolean }[] = [];
    if (points && zoom >= pointsMinZoom) {
      for (const pt of [...points].sort((a, b) => b.rank - a.rank)) {
        const cx = pt.x / unitsPerPx;
        const cy = pt.y / unitsPerPx;
        const textPx = pt.label.length * 6.2;
        const r = { x0: cx + 4, y0: cy - 8, x1: cx + 7 + textPx, y1: cy + 8 };
        const label = !hits(r);
        if (label) placed.push(r);
        pts.push({ p: pt, label });
      }
    }
    return { shownLabels: out, shownGroups: groups, shownPoints: pts };
  }, [groupBoxes, groupLabel, hideLabels, index, labels, map, marks, points, pointsMinZoom, unitsPerPx, zoom]);

  const areaName = (s: MapShape, i: number) => {
    if (!nameAreas) return `${label} ${i + 1}`;
    const item = index.byId.get(s.id) as PlaceItem | undefined;
    return item ? `${item.translit} (${item.native})` : `${label} ${i + 1}`;
  };

  return (
    <div className={`map ${className}`}>
      <svg
        ref={svgRef}
        className={`map-svg${onPick ? ' is-pickable' : ''}${zoomable ? ' is-zoomable' : ''}`}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        role="group"
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <path d={map.outline} className="map-sea-edge" strokeWidth={stroke(5)} />
        {map.shapes.map((s, i) => {
          const mark = marks[s.id];
          const gi = s.group ? groupIndex.get(s.group) ?? 0 : 0;
          const tint = s.group ? map.groups[gi]?.tint : undefined;
          return (
            <path
              key={s.id}
              data-id={s.id}
              d={s.d}
              className={`map-area ${tint !== undefined ? `map-ctint-${tint}` : `map-tint-${gi % 8}`}${mark ? ` is-${mark}` : ''}${hover === s.id ? ' is-hover' : ''}`}
              strokeWidth={stroke(0.8)}
              tabIndex={onPick ? 0 : undefined}
              role={onPick ? 'button' : undefined}
              aria-label={onPick ? areaName(s, i) : undefined}
              onClick={() => pick(s.id)}
              onKeyDown={onPick ? (e) => onKey(e, s.id) : undefined}
              onFocus={onPick ? () => setFocused(s.id) : undefined}
              onBlur={onPick ? () => setFocused((f) => (f === s.id ? null : f)) : undefined}
              onPointerEnter={onPick ? () => setHover(s.id) : undefined}
              onPointerLeave={onPick ? () => setHover((h) => (h === s.id ? null : h)) : undefined}
            />
          );
        })}
        {map.groups.map((g) => (
          <path key={g.id} d={g.d} className="map-group" strokeWidth={stroke(1.8)} />
        ))}
        {map.shapes
          .filter((s) => marks[s.id])
          .map((s) => (
            <path key={`m-${s.id}`} d={s.d} className={`map-mark is-${marks[s.id]}`} strokeWidth={stroke(2.4)} />
          ))}
        {/* Keyboard focus: a bright outline above everything else. */}
        {focused && index.mapShapes.get(focused) && <path d={index.mapShapes.get(focused)!.d} className="map-focus" strokeWidth={stroke(3)} />}
        {/* A ring makes small marked areas findable when zoomed out. */}
        {map.shapes
          .filter((s) => marks[s.id] && (s.box[2] - s.box[0]) / unitsPerPx < 26)
          .map((s) => (
            <circle key={`r-${s.id}`} cx={s.label[0]} cy={s.label[1]} r={stroke(15)} className={`map-ring is-${marks[s.id]}`} strokeWidth={stroke(2)} />
          ))}
        {shownLabels.map(({ s, text }) => (
          <text
            key={`l-${s.id}`}
            x={s.label[0]}
            y={s.label[1]}
            className={`map-label${labels === 'native' ? ' is-native' : ''}${marks[s.id] ? ' is-marked' : ''}`}
            fontSize={fontUnits}
            strokeWidth={stroke(3)}
            lang={labels === 'native' ? index.content.id : undefined}
          >
            {text}
          </text>
        ))}
        {shownGroups.map((g) => (
          <g key={`g-${g.id}`}>
            {g.from && <line x1={g.from[0]} y1={g.from[1]} x2={g.x - stroke(3)} y2={g.y} className="map-callout" strokeWidth={stroke(1)} />}
            <text x={g.x} y={g.y} className={`map-group-label${g.from ? ' is-callout' : ''}`} fontSize={fontUnits * 1.15} strokeWidth={stroke(3)}>
              {g.text}
            </text>
          </g>
        ))}
        {shownPoints.map(({ p, label: withLabel }) => (
          <g key={`p-${p.id}`} className="map-point">
            <circle cx={p.x} cy={p.y} r={stroke(2.6)} strokeWidth={stroke(1)} />
            {withLabel && (
              <text x={p.x + stroke(5)} y={p.y} fontSize={fontUnits * 0.95} strokeWidth={stroke(3)}>
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
      {zoomable && (
        <div className="map-zoom" aria-hidden={false}>
          <button type="button" className="map-zoom-btn" aria-label="+" onClick={() => zoomAt(1.6)}>
            +
          </button>
          <button type="button" className="map-zoom-btn" aria-label="−" onClick={() => zoomAt(1 / 1.6)}>
            −
          </button>
          <button type="button" className="map-zoom-btn" aria-label="⤢" disabled={zoom <= 1.01 && !focus?.length} onClick={() => setVb(clamp(fit(full, vb)))}>
            ⤢
          </button>
          {controls}
        </div>
      )}
    </div>
  );
}

const ARROWS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/** The nearest area in a direction (by label point), preferring ones straight ahead. */
function neighbour(shapes: MapShape[], fromId: string, [dx, dy]: [number, number]): string | null {
  const from = shapes.find((s) => s.id === fromId);
  if (!from) return null;
  let best: string | null = null;
  let bestScore = Infinity;
  for (const s of shapes) {
    if (s.id === fromId) continue;
    const vx = s.label[0] - from.label[0];
    const vy = s.label[1] - from.label[1];
    const ahead = vx * dx + vy * dy;
    if (ahead <= 0) continue;
    const side = Math.abs(vx * dy - vy * dx);
    const score = ahead + side * 2;
    if (score < bestScore) {
      bestScore = score;
      best = s.id;
    }
  }
  return best;
}

/** Whole map, keeping the current aspect ratio of the view box. */
function fit(full: Box, current: Box): Box {
  const ratio = current.h / current.w;
  if (full.h / full.w > ratio) {
    const w = full.h / ratio;
    return { x: (full.w - w) / 2, y: 0, w, h: full.h };
  }
  const h = full.w * ratio;
  return { x: 0, y: (full.h - h) / 2, w: full.w, h };
}

/** View box that shows the given areas with context (at least `minFrame` of the map width). */
function frameFor(width: number, height: number, full: Box, shapes: MapShape[], minFrame: number): Box {
  if (!shapes.length) return full;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of shapes) {
    x0 = Math.min(x0, s.box[0]);
    y0 = Math.min(y0, s.box[1]);
    x1 = Math.max(x1, s.box[2]);
    y1 = Math.max(y1, s.box[3]);
  }
  const ratio = height / width;
  let w = Math.max((x1 - x0) * 2.2, width * minFrame);
  let h = Math.max((y1 - y0) * 2.2, w * ratio);
  w = Math.max(w, h / ratio);
  h = w * ratio;
  if (w >= width) return full;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const x = Math.min(width - w, Math.max(0, cx - w / 2));
  const y = Math.min(height - h, Math.max(0, cy - h / 2));
  return { x, y, w, h };
}
