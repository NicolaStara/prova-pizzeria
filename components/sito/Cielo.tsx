"use client";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import { bus, onFrame, premi } from "@/components/cielo/bus";
import type { Campo, MondoApi } from "@/components/cielo/mondo";

export const ETICHETTE: [string, string][] = [
  ["sugo", "Sugo"], ["bufala", "Bufala"], ["ciliegino", "Ciliegino"], ["basilico", "Basilico"],
  ["peperoncini", "Peperoncini ripieni"], ["guanciale", "Guanciale"], ["cardi", "Cardi"], ["crema", "Crema di funghi"],
  ["cardoncello", "Cardoncello"], ["cipolla", "Cipolla"], ["salsiccia", "Salsiccia"], ["patate", "Patate"], ["carciofi", "Carciofi"], ["scamorza", "Pancetta e scamorza"],
  ["gamberoni", "Gamberoni"], ["bottarga", "Bottarga"], ["affumicati", "Tonno e spada affumicati"],
  ["scampi", "Scampi"], ["capesante", "Capesante"], ["asparagi", "Asparagi di mare"], ["zucchine", "Zucchine"], ["crudo", "Prosciutto crudo"],
];
export const LEGGI = 0.62; // parte di ogni atto in cui si legge; nel resto passa la luna
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const passo = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** il motore si scarica appena parte la pagina, senza aspettare che React abbia finito */
const motore = typeof window === "undefined" ? null : import("@/components/cielo/mondo");
/** La scena 3D dietro la pagina: lo scroll la guida, la pagina le lascia un riquadro (.campo) per ogni atto */
export default function Cielo() {
  const tela = useRef<HTMLCanvasElement>(null), tags = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    const html = document.documentElement, canvas = tela.current!, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mondo: MondoApi | null = null, morto = false, lenis: Lenis | null = null, raf = 0;
    const atti = [...document.querySelectorAll<HTMLElement>("section[data-atto]")], menu = document.getElementById("menu")!, testi = atti.map((a) => a.querySelector<HTMLElement>(".testo"));
    const barra = document.querySelector<HTMLElement>(".testata"), scritto = new Map<string, string>();
    /** scrive uno stile solo se è cambiato: ogni scrittura costa un ricalcolo */
    const stile = (e: HTMLElement | null, chi: string, nome: string, v: string) => { if (e && scritto.get(chi + nome) !== v) { scritto.set(chi + nome, v); e.style.setProperty(nome, v); } };
    let alti: { top: number; h: number }[] = [], mt = 0, mh = 0, vh = innerHeight, tutta = 1;
    const misura = () => {
      vh = innerHeight;
      const y = scrollY; alti = atti.map((a) => { const r = a.getBoundingClientRect(); return { top: r.top + y, h: r.height }; });
      const m = menu.getBoundingClientRect(); mt = m.top + y; mh = m.height; tutta = Math.max(1, html.scrollHeight - vh);
      const campi: Campo[] = atti.map((a) => { const p = a.querySelector(".pagina")!.getBoundingClientRect(), c = a.querySelector(".campo")!.getBoundingClientRect(); return { x: c.left, y: c.top - p.top, w: c.width, h: c.height }; });
      mondo?.setCampi(campi); mondo?.resize(); segui();
    };
    let vecchio = "";
    const segui = () => {
      const y = scrollY, fine = atti.length - 1; let u = 0;
      for (let i = 0; i < fine; i++) {
        const { top, h } = alti[i], s = clamp((y - top) / h); if (y < top && i) break;
        if (i === fine - 1) u = i + clamp((y - top) / Math.max(1, h - vh * 0.6)) * 0.98;
        else u = i + (s < LEGGI ? (s / LEGGI) * 0.5 : 0.5 + ((s - LEGGI) / (1 - LEGGI)) * 0.5);
      }
      const sulMenu = y + vh > mt, copre = y >= mt - 1 && y + vh <= mt + mh + 1;
      if (y + vh / 2 > mt + mh / 2) u = fine + clamp((y + vh - alti[fine].top) / Math.max(1, alti[fine].h)) * 0.99;
      else if (sulMenu) u = fine - 1 + 0.98;
      mondo?.setTarget(u); mondo?.setVisible(!copre);
      // i testi vanno e vengono con la luna; senza 3D restano fermi
      if (mondo) testi.forEach((t, i) => {
        if (!t) return;
        const { top, h } = alti[i], s = (y - top) / h, prima = i && i < fine ? alti[i - 1].h : vh;
        const v = i >= fine - 1 ? passo(-0.16, -0.02, (y - top) / (i === fine ? vh * 3 : prima)) : (i ? passo(-0.15, -0.02, (y - top) / prima) : 1) * (1 - passo(0.55, 0.70, s));
        stile(t, String(i), "opacity", v.toFixed(3)); t.classList.toggle("on", v > 0.35); // invisibile ma sempre raggiungibile da tastiera e lettori di schermo
      });
      stile(canvas, "tela", "--oltre", `${Math.min(0, alti[fine].top + alti[fine].h - y - vh).toFixed(0)}px`);
      stile(barra, "barra", "--letto", clamp(y / tutta).toFixed(4)); // sulla barra e non sulla radice: lì farebbe ricalcolare gli stili di tutta la pagina
      const tono = y + vh * 0.12 > mt && y + 30 < mt + mh ? "menu" : ""; if (tono !== vecchio) { vecchio = tono; html.dataset.menu = tono; }
    };

    const piatta = () => { html.classList.add("no-webgl"); scritto.clear(); testi.forEach((t) => { if (t) { t.style.opacity = ""; t.classList.add("on"); } }); };
    html.classList.add("js");
    const ro = new ResizeObserver(() => misura()); ro.observe(document.body);
    addEventListener("scroll", segui, { passive: true });
    // chi arriva col tasto Tab su una scena ancora spenta ci viene portato
    const fuoco = (e: FocusEvent) => { const t = e.target as Element, i = testi.findIndex((x) => x?.contains(t)); if (mondo && i >= 0 && !testi[i]!.classList.contains("on") && t.matches(":focus-visible")) { const y = i ? alti[i].top + alti[i].h * (i < atti.length - 1 ? 0.2 : 0) : 0; bus.scorri(y, true); } };
    document.addEventListener("focusin", fuoco);
    misura();
    void (async () => {
      try {
        const { createMondo } = await motore!;
        await document.fonts.ready; if (morto) return;
        mondo = createMondo(canvas, {
          reduced, tags: tags.current, onPrimo: () => html.classList.add("acceso"), onAperto: () => html.classList.add("aperto"),
          onFrame: (p) => { for (const f of onFrame) f(p); }, onAtto: (n) => { html.dataset.atto = String(n); },
        });
        misura();
      } catch (e) { console.warn("Scena 3D non disponibile", e); piatta(); }
    })();
    if (!reduced && matchMedia("(pointer: fine)").matches) {
      lenis = new Lenis({ lerp: 0.11, anchors: true });
      const giro = (t: number) => { lenis!.raf(t); raf = requestAnimationFrame(giro); }; raf = requestAnimationFrame(giro);
      bus.scorri = (y, subito) => lenis!.scrollTo(y, { immediate: subito });
      bus.ferma = (on) => { html.classList.toggle("fermo", on); if (on) lenis!.stop(); else lenis!.start(); };
    }

    /* ── la mano sulla pizza: ferma tiene premuto, di lato gira ── */
    let id = -1, x0 = 0, y0 = 0, d0 = 0, timer = 0;
    const giu = (e: PointerEvent) => {
      if (e.button || !(e.target as Element).closest(".campo")) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; d0 = bus.drag; clearTimeout(timer); timer = window.setTimeout(() => premi(true), 170);
    };
    const muovi = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0; if (Math.abs(dx) + Math.abs(e.clientY - y0) > 9 && !bus.press) clearTimeout(timer);
      if (Math.abs(dx) > 9 || bus.dragging) { bus.dragging = true; const max = html.dataset.atto === "4" ? 3 : html.dataset.atto === "8" ? 0.35 : 1; bus.drag = clamp(d0 - (dx / innerWidth) * 4.2, -max, max); }
    };
    const su = (e: Event) => { if (e instanceof PointerEvent && e.pointerId !== id) return; clearTimeout(timer); id = -1; if (bus.dragging && html.dataset.atto === "6" && Math.abs(bus.drag) > 0.25) bus.gira?.(Math.sign(bus.drag)); bus.dragging = false; premi(false); };
    addEventListener("pointerdown", giu); addEventListener("pointermove", muovi, { passive: true });
    for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, su);
    return () => {
      morto = true; cancelAnimationFrame(raf); clearTimeout(timer); lenis?.destroy(); mondo?.dispose(); ro.disconnect(); premi(false);
      removeEventListener("scroll", segui); document.removeEventListener("focusin", fuoco); removeEventListener("pointerdown", giu); removeEventListener("pointermove", muovi);
      for (const t of ["pointerup", "pointercancel", "blur"]) removeEventListener(t, su);
      html.classList.remove("js", "acceso", "aperto", "no-webgl", "fermo"); delete html.dataset.atto; delete html.dataset.menu;
    };
  }, []);
  return (
    <div className="cielo" aria-hidden="true">
      <canvas ref={tela} />
      {ETICHETTE.map(([id, t]) => <span key={id} className="tag" ref={(e) => { tags.current[id] = e; }}><i>{t}</i></span>)}
    </div>
  );
}
