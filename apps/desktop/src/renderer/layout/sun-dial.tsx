/**
 * The sun of the 3D view (design board "Vista 3D · sol", M5B.4): an arc from sunrise (06:00)
 * to sunset (18:00) with the sun on it, a dotted ring with the cardinal points around the model,
 * and the hour bar along the bottom. Dragging the sun along the arc sets the hour; dragging the
 * ring turns north, committed when the pointer is released (one undo step).
 *
 * Geometry note: the dial is drawn in its own 1000 × 600 box, not projected from the 3D scene.
 * The arc is half an ellipse: the sun at fraction t = (hour − 6) / 12 stands at
 * (cx + rx·cos πt, cy − h·sin πt). The ring is the ellipse (cx + rx·cos φ, cy − ry·sin φ); a
 * plan direction at angle φ from +x is shown at φ + north, so north (+y, φ = 90°) moves with it.
 */
import { useRef, useState, type JSX } from "react";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface SunDialProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
  /** Radians counter-clockwise from the plan's +y, as the project keeps it. */
  readonly north: number;
  readonly onNorth: (north: number) => void;
}

const [CX, CY, RX, RY, TOP] = [500, 430, 300, 105, 70];
const CARDINALS = [
  { key: "view3d.east", angle: 0 },
  { key: "view3d.northShort", angle: Math.PI / 2 },
  { key: "view3d.west", angle: Math.PI },
  { key: "view3d.south", angle: -Math.PI / 2 },
] as const;

export const hourLabel = (hour: number): string =>
  `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 === 0 ? "00" : "30"}`;

const sunAt = (hour: number): { x: number; y: number } => {
  const t = Math.min(1, Math.max(0, (hour - 6) / 12));
  return { x: CX + RX * Math.cos(Math.PI * t), y: CY - (CY - TOP) * Math.sin(Math.PI * t) };
};

/** The hour whose sun is nearest to dial x (half hours). */
export const hourAtX = (x: number): number => {
  const c = Math.min(1, Math.max(-1, (x - CX) / RX));
  return Math.round((6 + (12 * Math.acos(c)) / Math.PI) * 2) / 2;
};

const ringAngle = (x: number, y: number): number => Math.atan2(-(y - CY) / RY, (x - CX) / RX);

const ARC = `M ${String(CX + RX)} ${String(CY)} A ${String(RX)} ${String(CY - TOP)} 0 0 0 ${String(CX - RX)} ${String(CY)}`;

const toDial = (svg: SVGSVGElement, event: React.PointerEvent): { x: number; y: number } => {
  const m = svg.getScreenCTM();
  if (m === null) return { x: 0, y: 0 };
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
};

type Drag =
  | { readonly kind: "sun" }
  | { readonly kind: "ring"; readonly from: number; readonly north: number };

const useDialDrag = (props: SunDialProps) => {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | undefined>(undefined);
  const [north, setNorth] = useState<number | undefined>(undefined);
  const start = (kind: "sun" | "ring") => (event: React.PointerEvent) => {
    if (svg.current === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = toDial(svg.current, event);
    drag.current =
      kind === "sun" ? { kind } : { kind, from: ringAngle(p.x, p.y), north: props.north };
  };
  const move = (event: React.PointerEvent): void => {
    const d = drag.current;
    if (d === undefined || svg.current === null) return;
    const p = toDial(svg.current, event);
    if (d.kind === "sun") props.onChange({ hour: hourAtX(p.x) });
    else setNorth(d.north + ringAngle(p.x, p.y) - d.from);
  };
  const end = (): void => {
    if (drag.current?.kind === "ring" && north !== undefined) props.onNorth(north);
    drag.current = undefined;
    setNorth(undefined);
  };
  return { svg, start, move, end, north: north ?? props.north };
};

interface SunHandleProps {
  readonly hour: number;
  readonly onPointerDown: (event: React.PointerEvent) => void;
}

/** The sun on its arc with its label ("Manhã 09:00"); dragged to set the hour. */
const SunHandle = ({ hour, onPointerDown }: SunHandleProps): JSX.Element => {
  const t = useTranslate();
  const sun = sunAt(hour);
  const part = t(hour < 12 ? "view3d.morning" : "view3d.afternoon");
  return (
    <g
      aria-label={t("view3d.hour", { hour: hourLabel(hour) })}
      className="app-sun-handle"
      onPointerDown={onPointerDown}
      role="slider"
      aria-valuemin={6}
      aria-valuemax={18}
      aria-valuenow={hour}
    >
      <circle cx={sun.x} cy={sun.y} r={16} />
      <text className="app-sun-label" x={sun.x + 28} y={sun.y + 5}>
        {`${part} ${hourLabel(hour)}`}
      </text>
    </g>
  );
};

export const SunDial = (props: SunDialProps): JSX.Element => {
  const t = useTranslate();
  const { svg, start, move, end, north } = useDialDrag(props);
  return (
    <svg
      aria-label={t("view3d.sunDial")}
      className="app-sun-dial"
      onPointerCancel={end}
      onPointerMove={move}
      onPointerUp={end}
      preserveAspectRatio="xMidYMid meet"
      ref={svg}
      role="group"
      viewBox="0 0 1000 600"
    >
      <path className="app-sun-arc" d={ARC} />
      <ellipse className="app-sun-ring" cx={CX} cy={CY} rx={RX} ry={RY} />
      <ellipse
        aria-label={t("view3d.northRing")}
        className="app-sun-ring-handle"
        cx={CX}
        cy={CY}
        onPointerDown={start("ring")}
        rx={RX}
        ry={RY}
      />
      {CARDINALS.map((c) => (
        <text
          className="app-sun-cardinal"
          key={c.key}
          x={CX + (RX + 26) * Math.cos(c.angle + north)}
          y={CY - (RY + 18) * Math.sin(c.angle + north) + 4}
        >
          {t(c.key)}
        </text>
      ))}
      <SunHandle hour={props.settings.hour} onPointerDown={start("sun")} />
    </svg>
  );
};
