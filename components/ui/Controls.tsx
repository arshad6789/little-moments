"use client";
import { useId, type CSSProperties, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { cx } from "@/lib/utils";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Shows a reset button whenever the value differs. */
  initial?: number;
  tip?: string;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}
export function Slider({ label, value, min, max, step = 1, initial, tip, format, onChange }: SliderProps) {
  const id = useId();
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const origin = min < 0 ? pct(0) : 0;
  const style = { "--a": `${Math.min(origin, pct(value))}%`, "--b": `${Math.max(origin, pct(value))}%` } as CSSProperties;
  const changed = initial !== undefined && Math.abs(value - initial) > step / 2;
  return (
    <div>
      <div className="flex h-7 items-center gap-2">
        <label htmlFor={id} title={tip} className="grow">{label}</label>
        {changed && (
          <button type="button" onClick={() => onChange(initial)} aria-label={`Reset ${label.toLowerCase()}`} title={`Reset ${label.toLowerCase()}`} className="-my-2 grid size-9 place-items-center rounded-md text-bark hover:bg-sand/60">
            <RotateCcw size={15} aria-hidden />
          </button>
        )}
        <output htmlFor={id} className="w-12 text-right tabular-nums text-bark">{format ? format(value) : value > 0 && min < 0 ? `+${value}` : value}</output>
      </div>
      <input id={id} type="range" className="range" style={style} min={min} max={max} step={step} value={value} aria-valuetext={format?.(value)} onChange={(e) => onChange(Number(e.target.value))} onDoubleClick={() => initial !== undefined && onChange(initial)} />
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode; name?: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-[9px] bg-sand/60 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} aria-label={o.name} title={o.name} onClick={() => onChange(o.value)}
          className={cx("flex min-h-10 grow items-center justify-center gap-1.5 rounded-md px-2 transition-colors", o.value === value ? "bg-leaf font-semibold shadow-sm" : "text-bark hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Swatches({ label, value, options, onChange, large }: { label: string; value: string; options: { value: string; name: string }[]; onChange: (v: string) => void; large?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} aria-label={o.name} title={o.name} onClick={() => onChange(o.value)}
          className={cx("fibre border border-bark/30 ring-offset-2 ring-offset-leaf transition-shadow", large ? "h-11 w-16 rounded-md" : "size-10 rounded-full", o.value === value && "ring-2 ring-ink")}
          style={{ backgroundColor: o.value }} />
      ))}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <span className="grow">
        {label}
        {hint && <span className="block text-[0.95rem] leading-snug text-bark">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-kraft/60 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-6 after:rounded-full after:bg-leaf after:shadow after:transition-[translate] peer-checked:bg-ink peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink" />
    </label>
  );
}

export function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-sand py-5 first:pt-1 last:border-0">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h3 className="font-text text-[1.05rem]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
