type P = { size?: number };
const S = ({ size = 18, children }: P & { children: React.ReactNode }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
export const Telefono = (p: P) => <S {...p}><path d="M5 3h4l2 5-2.6 1.7a12 12 0 0 0 5.9 5.9L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3Z" /></S>;
export const Whatsapp = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.2-.4.700-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200c0 1.300.9 2.500 1 2.700.2.2 1.900 2.900 4.500 4 1.700.7 2.300.8 3.200.6.5-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.5-.3Z" /></svg>;
export const Strada = (p: P) => <S {...p}><path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z" /><circle cx="12" cy="9.500" r="2.400" /></S>;
export const Instagram = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.7" /><circle cx="16.6" cy="7.4" r=".6" fill="currentColor" /></svg>;
export const Facebook = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 21v-7.500h2.600l.4-3H14V8.600c0-.9.3-1.500 1.500-1.500H17V4.400A20 20 0 0 0 14.700 4.300C12.400 4.300 11 5.700 11 8.200v2.300H8.300v3H11V21h3Z" /></svg>;
export const Lente = (p: P) => <S {...p}><circle cx="11" cy="11" r="6.500" /><path d="m20 20-4.200-4.200" /></S>;
export const Chiudi = (p: P) => <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>;
/** Le tre misure sono fasi: spicchio al pezzo, mezza la ridotta, piena la grande */
export const Fase = ({ m, size = 18 }: P & { m: "pezzo" | "ridotta" | "grande" }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="fase"><circle cx="10" cy="10" r="8.500" className="ombra" />
    <path className="luce" d={m === "grande" ? "M10 1.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17" : m === "ridotta" ? "M10 1.500a8.500 8.500 0 0 1 0 17Z" : "M10 1.500a8.500 8.500 0 0 1 0 17a12 12 0 0 0 0-17"} /></svg>
);
