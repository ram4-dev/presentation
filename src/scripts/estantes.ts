/*
 * Los libros hechos HTML. Lo usan la página al construirse y el navegador al cambiar la ficha,
 * así que acá no hay DOM: solo texto.
 */
import type { Estado, Libro } from './libros';

const ESTANTES: [Estado, string][] = [['leyendo', 'Reading'], ['leido', 'Read'], ['quiero', 'Want to read']];
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const limpio = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const corto = (l: Libro) => l.titulo.split(/:\s/)[0]!;

/** Un número fijo por libro, para que cada lomo sea siempre el mismo. */
const azar = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; };

/** Más páginas, más ancho. Siempre en pares: cada grano mide 2 px. */
const ancho = (l: Libro) => 2 * Math.round(Math.min(56, Math.max(24, 15 + (l.paginas ?? 260) / 17)) / 2);

/** El título que entra en el lomo: una línea, o dos si es ancho. Lo que no entra se corta con puntos. */
function rotulo(l: Libro, alto: number) {
  const entra = Math.floor((alto - 42) / 6.9), lineas = [''], tope = ancho(l) >= 32 ? 2 : 1;
  for (const palabra of corto(l).split(' ')) {
    const junta = `${lineas.at(-1)} ${palabra}`.trim();
    if (junta.length <= entra || !lineas.at(-1)) lineas[lineas.length - 1] = junta;
    else if (lineas.length < tope) lineas.push(palabra);
    else {
      const lugar = entra - lineas.at(-1)!.length - 3;
      lineas[lineas.length - 1] += lugar >= 3 ? ` ${palabra.slice(0, lugar)}…` : '…';
      break;
    }
  }
  return lineas.map(limpio).join('<br>');
}

export const enlace = (l: Libro) => (l.id ? `https://www.goodreads.com/book/show/${l.id}` : undefined);

const datos = (l: Libro) => [
  l.paginas && `${l.paginas} pages`,
  l.estado === 'leido' && l.leido && `${MESES[Number(l.leido.slice(5, 7)) - 1]} ${l.leido.slice(0, 4)}`,
  l.nota && `${l.nota}/5`,
].filter(Boolean).join(' · ');

export function ficha(l: Libro) {
  const url = enlace(l), titulo = `<span class="trazar">${limpio(l.titulo)}</span>`;
  return `${url ? `<a class="titulo" href="${url}">${titulo}</a>` : `<span class="titulo">${titulo}</span>`}<span class="suave autor">${limpio(l.autor)}</span><span class="mono datos">${datos(l)}</span>`;
}

function lomo(l: Libro, i: number, elegido: boolean) {
  const h = azar(l.titulo + l.autor), alto = 140 + 6 * (h % 5);
  const dice = `${l.titulo} by ${l.autor}. ${datos(l).replaceAll(' · ', ', ').replace('/5', ' out of 5')}`;
  return `<div class="lomo" role="option" aria-selected="${elegido}" tabindex="${elegido ? 0 : -1}" aria-label="${limpio(dice)}" data-i="${i}" data-tono="${(h >>> 8) % 3}" style="--w:${ancho(l)}px;--h:${alto}px"><span class="tapa"><span class="rotulo">${rotulo(l, alto)}</span></span></div>`;
}

/** Para la portada: un solo estante que se recorre de costado, con una ficha para todos. */
export function tira(libros: Libro[]) {
  let primero: Libro | undefined;
  const tramos = ESTANTES.map(([estado, nombre]) => {
    const suyos = libros.map((l, i) => [l, i] as const).filter(([l]) => l.estado === estado);
    if (!suyos.length) return '';
    primero ??= suyos[0]![0];
    const parados = suyos.map(([l, i]) => lomo(l, i, l === primero)).join('');
    return `<div class="estante ${estado}" role="group" aria-labelledby="${estado}"><div class="lomos" role="presentation">${parados}</div><span class="mono tramo" id="${estado}">${nombre} ${suyos.length}</span></div>`;
  }).join('');
  return primero ? `<div class="tira"><p class="ficha">${ficha(primero)}</p><div class="corredera" role="listbox" aria-label="Books" aria-orientation="horizontal">${tramos}</div></div>` : '';
}

export function estantes(libros: Libro[]) {
  return ESTANTES.map(([estado, nombre]) => {
    const suyos = libros.map((l, i) => [l, i] as const).filter(([l]) => l.estado === estado);
    if (!suyos.length) return '';
    const cabeza = `<h2 id="${estado}">${nombre} <span class="mono">${suyos.length}</span></h2>`;

    // Hasta cuatro se listan al lado; si son más, van como en los otros estantes.
    if (estado === 'leyendo' && suyos.length <= 4) {
      const parados = suyos.map(([l, i]) => lomo(l, i, false).replace(/ role="option".*? data-i/, ' data-i')).join('');
      const filas = suyos.map(([l]) => `<li class="ficha">${ficha(l)}</li>`).join('');
      return `<section class="estante leyendo" aria-labelledby="${estado}">${cabeza}<div class="mesa"><div class="lomos" aria-hidden="true">${parados}</div><ul>${filas}</ul></div></section>`;
    }

    let anio = '';
    const parados = suyos.map(([l, i], n) => {
      const suyo = l.leido?.slice(0, 4) ?? (anio && 'earlier'); // si ninguno tiene fecha, no hay nada que marcar
      const cambia = estado === 'leido' && suyo !== anio, uno = lomo(l, i, n === 0);
      anio = suyo;
      // El año va pegado a su primer libro, para no quedar solo al final de una fila.
      return cambia ? `<div class="junto" role="presentation"><span class="marca mono" aria-hidden="true">${suyo}</span>${uno}</div>` : uno;
    }).join('');
    return `<section class="estante ${estado}" aria-labelledby="${estado}">${cabeza}<p class="ficha">${ficha(suyos[0]![0])}</p><div class="lomos" role="listbox" aria-labelledby="${estado}" aria-orientation="horizontal">${parados}</div><button class="enlace todos" type="button" hidden>Show all ${suyos.length}</button></section>`;
  }).join('');
}
