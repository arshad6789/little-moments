import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils";

type Variant = "primary" | "outline" | "quiet" | "danger";
export function buttonClass(variant: Variant = "primary", small = false) {
  return cx(
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[7px] font-semibold transition-[background-color,box-shadow,translate] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
    small ? "min-h-10 px-3.5 text-[0.95rem]" : "min-h-12 px-5",
    variant === "primary" && "bg-ink text-leaf shadow-card hover:bg-[#4a3628]",
    variant === "outline" && "border border-bark/50 bg-leaf/70 text-ink hover:bg-leaf",
    variant === "quiet" && "text-ink hover:bg-sand/60",
    variant === "danger" && "bg-brick text-leaf hover:bg-[#7f3b32]",
  );
}

interface Props extends ComponentProps<"button"> { variant?: Variant; small?: boolean; icon?: LucideIcon }
export function Button({ variant, small, icon: Icon, className, children, ...rest }: Props) {
  return (
    <button type="button" className={cx(buttonClass(variant, small), className)} {...rest}>
      {Icon && <Icon size={small ? 17 : 19} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  );
}

interface IconProps extends ComponentProps<"button"> { label: string; icon: LucideIcon; tipSide?: "up" | "left" | "right"; pressed?: boolean }
export function IconButton({ label, icon: Icon, tipSide, pressed, className, ...rest }: IconProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-tip={label}
      data-tip-side={tipSide}
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-[7px] transition-colors disabled:opacity-35 lg:size-10",
        pressed ? "bg-ink text-leaf" : "text-ink hover:bg-sand/60",
        className,
      )}
      {...rest}
    >
      <Icon size={19} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
