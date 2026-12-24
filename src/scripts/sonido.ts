/*
 * El audio del sitio: un solo motor para el logo y la música.
 * Los navegadores no dejan sonar nada hasta el primer clic, salvo en sitios que ya se usan
 * mucho. Acá se sabe en qué estado estamos, y cada uno decide qué hacer con eso.
 */
const cambios = new EventTarget();
const usos = new Set<string>();
let ctx: AudioContext | undefined, permitido = false, pausa = 0;
// Siempre arranca prendido; si alguien lo apaga, dura lo que dura la visita.
let prendido = true;
try { prendido = sessionStorage.getItem('sonido') !== 'no'; } catch { /* navegación privada */ }

export const encendido = () => prendido;
/** Todavía no hubo un clic: el navegador no deja sonar. */
export const bloqueado = () => !permitido;
export const sonando = () => ctx?.state === 'running';
export const alCambiar = (fn: () => void) => cambios.addEventListener('cambio', fn);
const avisar = () => cambios.dispatchEvent(new Event('cambio'));

export function encender(si: boolean) {
  if (si === prendido) return;
  prendido = si;
  try { sessionStorage.setItem('sonido', si ? 'si' : 'no'); } catch { /* navegación privada */ }
  avisar();
}

export function motor() {
  if (!ctx) {
    ctx = new AudioContext();
    ctx.addEventListener('statechange', () => { permitido ||= sonando(); avisar(); });
  }
  return ctx;
}

/** Pide permiso para sonar. Solo sirve dentro de un clic o una tecla. */
export const despertar = () => { if (!sonando()) motor().resume().catch(() => { /* seguimos esperando */ }); };

/** Mientras alguien lo use, el motor corre; cuando nadie suena, descansa. */
export function usar(quien: string) {
  clearTimeout(pausa);
  usos.add(quien);
  if (permitido) despertar();
}
export function soltar(quien: string) {
  usos.delete(quien);
  clearTimeout(pausa);
  if (!usos.size) pausa = window.setTimeout(() => { if (sonando()) ctx!.suspend(); }, 500);
}

export const enUso = (quien: string) => usos.has(quien);

/** En qué golpe va la música, para quien quiera bailar. -1 si no hay ritmo. */
let compas = () => -1;
export const golpe = () => compas();
export const marcar = (fn: () => number) => { compas = fn; };

/** La música baja mientras suena el logo. */
export const pisar = () => cambios.dispatchEvent(new Event('pisar'));
export const alPisar = (fn: () => void) => cambios.addEventListener('pisar', fn);
