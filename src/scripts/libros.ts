/*
 * Del export de Goodreads a los libros del sitio: `librosDe` es para `herramientas/libros.mjs`.
 * Solo pasan los datos que se muestran: el export también trae notas privadas y reseñas.
 */
export type Estado = 'leyendo' | 'leido' | 'quiero';
export interface Libro { titulo: string; autor: string; estado: Estado; paginas?: number; nota?: number; leido?: string; id?: string }

const ESTADOS: Record<string, Estado> = { 'currently-reading': 'leyendo', read: 'leido', 'to-read': 'quiero' };

/** CSV con comillas: los títulos traen comas y las reseñas, saltos de línea. */
function filasDe(csv: string) {
  const filas: string[][] = [];
  let fila: string[] = [], celda = '', dentro = false;
  const cerrarFila = () => { fila.push(celda.replace(/\r$/, '')); filas.push(fila); fila = []; celda = ''; };
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i]!;
    if (dentro) {
      if (c !== '"') celda += c;
      else if (csv[i + 1] === '"') { celda += '"'; i++; }
      else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n') cerrarFila();
    else celda += c;
  }
  if (celda || fila.length) cerrarFila();
  return filas;
}

export function librosDe(csv: string): Libro[] {
  const [cabeza = [], ...filas] = filasDe(csv.replace(/^\uFEFF/, ''));
  const col = (n: string) => cabeza.indexOf(n);
  const t = col('Title'), a = col('Author'), e = col('Exclusive Shelf'), p = col('Number of Pages');
  const n = col('My Rating'), l = col('Date Read'), s = col('Date Added'), b = col('Book Id');
  if (t < 0 || a < 0 || e < 0) throw new Error('Ese archivo no es un export de Goodreads.');
  const fecha = (v = '') => (/^\d{4}\/\d{2}\/\d{2}$/.test(v) ? v.replaceAll('/', '-') : undefined);
  // Lo último primero: por fecha de lectura, o de agregado si falta leerlo. Los leídos sin fecha van al final.
  const cuando = (f: string[]) => (f[e] === 'read' ? fecha(f[l]) : fecha(f[s])) ?? '';
  return filas.sort((x, y) => cuando(y).localeCompare(cuando(x))).flatMap((f): Libro[] => {
    const estado = ESTADOS[f[e] ?? ''], titulo = f[t] ?? '';
    if (!estado || !titulo) return [];
    return [{
      titulo: titulo.replace(/\s*\([^()]*#[^()]*\)\s*$/, '').trim(), // sin la serie: "Dune (Dune, #1)"
      autor: (f[a] ?? '').replace(/\s+/g, ' ').trim(),
      estado,
      paginas: Number(f[p]) || undefined,
      nota: Number(f[n]) || undefined,
      leido: fecha(f[l]),
      id: /^\d+$/.test(f[b] ?? '') ? f[b] : undefined,
    }];
  });
}

/** Los libros de hoy, si la rutina mensual los cambió desde que se armó la página. */
export async function librosNuevos(tengo: Libro[] = []): Promise<Libro[] | undefined> {
  try {
    const r = await fetch('/api/libros', { signal: AbortSignal.timeout(8000) });
    const hoy = r.ok ? await r.json() as Libro[] : [];
    if (hoy.length && JSON.stringify(hoy) !== JSON.stringify(tengo)) return hoy;
  } catch { /* quedan los de la página */ }
  return undefined;
}
