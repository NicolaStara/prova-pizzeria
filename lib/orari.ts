// Dal menu digitale: tutti i giorni 17:00-22:00, martedì chiuso. L'ora è sempre quella italiana.
export const APRE = 17 * 60, CHIUDE = 22 * 60, RIPOSO = 2; // martedì
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

/** Giorno della settimana e minuti da mezzanotte, a Iglesias */
export function adesso(now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hourCycle: "h23", weekday: "short", hour: "numeric", minute: "numeric" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { giorno: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), minuti: Number(p.hour) * 60 + Number(p.minute) };
}
export function stato(now: Date): { aperto: boolean; testo: string } {
  const { giorno, minuti } = adesso(now), oggi = giorno !== RIPOSO;
  if (oggi && minuti >= APRE && minuti < CHIUDE) return { aperto: true, testo: `Aperti ora, fino alle ${hm(CHIUDE)}` };
  if (oggi && minuti < APRE) return { aperto: false, testo: `Apriamo oggi alle ${hm(APRE)}` };
  const domani = (giorno + 1) % 7;
  if (domani !== RIPOSO) return { aperto: false, testo: `Chiusi, riapriamo domani alle ${hm(APRE)}` };
  return { aperto: false, testo: `Chiusi, riapriamo ${GIORNI[(giorno + 2) % 7]} alle ${hm(APRE)}` };
}
/** Orari di ritiro ogni quarto d'ora, da mezz'ora dopo adesso se si è già aperti */
export function ritiri(now: Date) {
  const { giorno, minuti } = adesso(now), da = giorno !== RIPOSO && minuti < CHIUDE - 30 ? Math.max(APRE + 15, Math.ceil((minuti + 30) / 15) * 15) : APRE + 15, out: string[] = [];
  for (let m = da; m <= CHIUDE; m += 15) out.push(hm(m));
  return out;
}
