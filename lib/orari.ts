// Dal menu digitale: tutti i giorni 17:00-22:00, martedì chiuso. L'ora è sempre quella italiana.
export const APRE = 17 * 60, CHIUDE = 22 * 60, RIPOSO = 2; // martedì
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
/** Giorni diversi dal solito, annunciati dalla pizzeria su Facebook: true aperti, false chiusi. Valgono anche per la scheda di Google */
export const ECCEZIONI: Record<string, boolean> = { "2026-12-22": true, "2026-12-24": false, "2026-12-25": false };
const apre = (data: string, giorno: number) => ECCEZIONI[data] ?? giorno !== RIPOSO;
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

/** Data, giorno della settimana e minuti da mezzanotte, a Iglesias */
export function adesso(now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "numeric", minute: "numeric" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, giorno: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), minuti: Number(p.hour) * 60 + Number(p.minute) };
}
export function stato(now: Date): { aperto: boolean; testo: string } {
  const { data, giorno, minuti } = adesso(now), oggi = apre(data, giorno);
  if (oggi && minuti >= APRE && minuti < CHIUDE) return { aperto: true, testo: `Aperti ora, fino alle ${hm(CHIUDE)}` };
  if (oggi && minuti < APRE) return { aperto: false, testo: `Apriamo oggi alle ${hm(APRE)}` };
  let n = 1; while (!apre(new Date(Date.parse(data) + n * 864e5).toISOString().slice(0, 10), (giorno + n) % 7)) n++;
  return { aperto: false, testo: `Chiusi, riapriamo ${n === 1 ? "domani" : GIORNI[(giorno + n) % 7]} alle ${hm(APRE)}` };
}
/** Orari di ritiro ogni quarto d'ora, da mezz'ora dopo adesso se si è già aperti */
export function ritiri(now: Date) {
  const { data, giorno, minuti } = adesso(now), da = apre(data, giorno) && minuti < CHIUDE - 30 ? Math.max(APRE + 15, Math.ceil((minuti + 30) / 15) * 15) : APRE + 15, out: string[] = [];
  for (let m = da; m <= CHIUDE; m += 15) out.push(hm(m));
  return out;
}
