"use client";
import { useEffect, useRef } from "react";
import { Check, TriangleAlert, X } from "lucide-react";
import { dismissToast, useFeedback } from "@/lib/store/feedback";
import { Button } from "./Button";

/** Toasts and the shared confirmation dialog. */
export function Feedback() {
  const { toasts, confirm } = useFeedback();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (confirm && d && !d.open) d.showModal();
    if (!confirm && d?.open) d.close();
  }, [confirm]);
  return (
    <>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 top-16 z-[60] flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="toast flex max-w-md items-start gap-2.5 rounded-lg border border-kraft/60 bg-leaf py-2.5 pl-3.5 pr-1.5 shadow-card">
            {t.tone === "ok" ? <Check size={18} className="mt-0.5 shrink-0 text-[#5f7048]" aria-hidden /> : <TriangleAlert size={18} className="mt-0.5 shrink-0 text-brick" aria-hidden />}
            <span className="leading-snug">{t.text}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="pointer-events-auto -my-1.5 grid size-9 shrink-0 place-items-center rounded-md hover:bg-sand/60"><X size={16} aria-hidden /></button>
          </div>
        ))}
      </div>
      <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); confirm?.resolve(false); }} aria-labelledby="confirm-title" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl bg-leaf p-6 text-ink shadow-2xl backdrop:bg-ink/45">
        {confirm && (
          <>
            <h2 id="confirm-title" className="font-display text-2xl leading-tight">{confirm.title}</h2>
            <p className="mt-2 text-bark">{confirm.body}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="quiet" onClick={() => confirm.resolve(false)}>Keep it</Button>
              <Button variant={confirm.danger ? "danger" : "primary"} onClick={() => confirm.resolve(true)}>{confirm.action}</Button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
