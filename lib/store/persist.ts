import type { StoreApi } from "zustand";
import { idbGet, idbSet } from "./idb";

/** Loads a slice once, then saves it after changes settle and whenever the page is hidden. */
export function persist<S extends { ready: boolean }, P>(store: StoreApi<S>, key: string, pick: (s: S) => P, load: (saved: P) => Partial<S>) {
  let started = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: P | undefined;
  const same = (a: P, b: P | undefined) => !!b && Object.keys(a as object).every((k) => (a as never)[k] === (b as never)[k]);
  const save = () => {
    clearTimeout(timer);
    timer = undefined;
    const p = pick(store.getState());
    if (same(p, last)) return;
    last = p;
    idbSet("state", key, p).catch(() => {});
  };
  return function hydrate() {
    if (started) return;
    started = true;
    idbGet<P>("state", key)
      .catch(() => undefined)
      .then((saved) => {
        store.setState({ ...(saved ? load(saved) : {}), ready: true } as Partial<S>);
        last = pick(store.getState());
        store.subscribe(() => {
          clearTimeout(timer);
          timer = setTimeout(save, 500);
        });
        document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && save());
        window.addEventListener("pagehide", save);
      });
  };
}
