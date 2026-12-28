// Actualiza src/data/libros.json con mi biblioteca de Goodreads:
//   node herramientas/libros.mjs                 la baja con Aside, donde ya tengo la sesión iniciada
//   ASIDE_PROFILE=<id> node herramientas/libros.mjs    lo mismo, en ese perfil (los lista `aside host profiles`)
//   node herramientas/libros.mjs <export.csv>    usa un export bajado a mano de goodreads.com/review/import
// El export trae notas privadas y reseñas: nunca se guarda en el repo ni se muestra.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { librosDe } from '../src/scripts/libros.ts';

const DESTINO = new URL('../src/data/libros.json', import.meta.url);

/* Corre dentro de Aside. En esa página también se importa y se borra todo: solo se toca "Export Library". */
const BAJAR = `
const g = await openTab('https://www.goodreads.com/review/import');
try {
  const boton = g.getByRole('button', { name: 'Export Library', exact: true });
  if (new URL(g.url()).pathname !== '/review/import' || !(await boton.count())) throw new Error('SIN_SESION');
  const listo = g.getByRole('link', { name: /^Your export from/ });
  const leer = async () => ((await listo.count()) ? (await listo.first().innerText()).trim() : '');
  const antes = await leer();
  await boton.click();
  let ahora = antes;
  for (let i = 0; i < 20 && (!ahora || ahora === antes); i++) {
    await sleep(4000);
    if (i % 4 === 3) await g.goto('https://www.goodreads.com/review/import');
    ahora = await leer();
  }
  // Goodreads marca el export con hora y minuto: si no cambió, es de recién o no salió.
  if (!ahora) throw new Error('SIN_EXPORT');
  const url = new URL(await listo.first().getAttribute('href'), g.url());
  if (url.hostname !== 'www.goodreads.com') throw new Error('ENLACE_RARO');
  const r = await fetch(url.href);
  if (!r.ok) throw new Error('DESCARGA_' + r.status);
  console.log('<<<' + (ahora === antes ? 'viejo' : 'nuevo') + '|' + ahora + '|' + Buffer.from(await r.arrayBuffer()).toString('base64') + '>>>');
} finally { await closeTab(g); }
`;
const PERFIL = process.env.ASIDE_PROFILE?.trim();
const FALLAS = {
  SIN_SESION: `Goodreads no tiene la sesión iniciada en ${PERFIL ? `el perfil ${PERFIL} de Aside (ASIDE_PROFILE)` : 'el perfil que Aside elige solo'}. Iniciala ahí, o elegí otro con ASIDE_PROFILE (los lista "aside host profiles"), y volvé a correr esto.`,
  SIN_EXPORT: 'Goodreads no terminó de armar el export. Probá de nuevo en unos minutos.',
  ENLACE_RARO: 'El enlace del export no es de goodreads.com. No bajé nada.',
};

function bajar() {
  let salida;
  try {
    salida = execFileSync('aside', ['repl', ...(PERFIL ? ['--profile', PERFIL] : []), '--agent', 'claude-code', '--title', 'Exportar biblioteca de Goodreads', '--file', '-'],
      { input: BAJAR, encoding: 'utf8', timeout: 150000, maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    const dicho = `${e.stdout ?? ''}${e.stderr ?? ''}`, cual = Object.keys(FALLAS).find((k) => dicho.includes(k));
    throw new Error(FALLAS[cual] ?? `Aside no pudo bajar el export (${/DESCARGA_\d+/.exec(dicho)?.[0] ?? e.code ?? 'sin detalle'}).`);
  }
  const m = /<<<(nuevo|viejo)\|([^|]*)\|([A-Za-z0-9+/=\s]+)>>>/.exec(salida);
  if (!m) throw new Error('Aside respondió sin el export.');
  console.log(m[1] === 'nuevo' ? `Export nuevo: ${m[2]}` : `Goodreads no generó uno nuevo; uso el que había: ${m[2]}`);
  return Buffer.from(m[3], 'base64').toString('utf8');
}

try {
  const archivo = process.argv[2];
  const libros = librosDe(archivo ? readFileSync(archivo, 'utf8') : bajar());
  const antes = JSON.parse(readFileSync(DESTINO, 'utf8'));
  // Si de golpe faltan muchos, algo salió mal en el export: mejor no pisar nada.
  if (!libros.length || libros.length < antes.length * 0.8) throw new Error(`El export trae ${libros.length} libros y había ${antes.length}. No cambié nada.`);
  writeFileSync(DESTINO, `[\n${libros.map((l) => ` ${JSON.stringify(l)}`).join(',\n')}\n]\n`);
  const son = (e, lista = libros) => lista.filter((l) => l.estado === e).length;
  console.log(`${libros.length} libros (había ${antes.length}): ${son('leyendo')} leyendo, ${son('leido')} leídos, ${son('quiero')} por leer`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
