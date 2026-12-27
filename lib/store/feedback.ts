import { create } from "zustand";

export interface Toast { id: number; text: string; tone: "ok" | "error" }
export interface Confirm { title: string; body: string; action: string; danger?: boolean; resolve: (yes: boolean) => void }

export const useFeedback = create<{ toasts: Toast[]; confirm: Confirm | null }>(() => ({ toasts: [], confirm: null }));

let n = 0;
/** Problems stay until read; a new success message replaces the last one. */
export function toast(text: string, tone: Toast["tone"] = "ok") {
  const id = ++n;
  useFeedback.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.tone === "error").slice(-2), { id, text, tone }] }));
  setTimeout(() => dismissToast(id), tone === "error" ? 8000 : 3600);
}
export const dismissToast = (id: number) => useFeedback.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));

export function askConfirm(c: Omit<Confirm, "resolve">) {
  return new Promise<boolean>((resolve) =>
    useFeedback.setState({ confirm: { ...c, resolve: (y) => { useFeedback.setState({ confirm: null }); resolve(y); } } }),
  );
}
export const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
