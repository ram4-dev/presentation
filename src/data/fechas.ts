const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12' o '2026-12-24' → 'Dec 2026'. */
export const mes = (iso: string) => `${MESES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
/** 'Dec 2025 – Present'. Sin `hasta`, sigue en curso. */
export const periodo = (desde: string, hasta?: string) => `${mes(desde)} – ${hasta ? mes(hasta) : 'Present'}`;
