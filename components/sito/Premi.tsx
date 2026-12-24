"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { onFrame, premi } from "@/components/cielo/bus";

/** Tieni premuto: la luna nera scivola sul disco giallo, e nella scena succede qualcosa */
export default function Premi({ azione }: { azione: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let scritto = "";
    const f = (p: number) => { const v = p.toFixed(3); if (v !== scritto) ref.current?.style.setProperty("--p", scritto = v); }, off = () => premi(false);
    onFrame.add(f); for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, off);
    return () => { onFrame.delete(f); for (const t of ["pointerup", "pointercancel", "blur"]) removeEventListener(t, off); };
  }, []);
  const tasto = (giu: boolean) => (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); premi(giu); } };
  return (
    <button ref={ref} type="button" className="premi" onPointerDown={() => premi(true)} onKeyDown={tasto(true)} onKeyUp={tasto(false)} onBlur={() => premi(false)} onContextMenu={(e) => e.preventDefault()}>
      <span className="astro" aria-hidden="true"><i /></span><span><b>{azione}</b><small>Tieni premuto</small></span>
    </button>
  );
}
