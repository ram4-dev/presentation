import { BLUE_NOISE } from '../brand/bitmaps';
import { enlace, estantes, ficha, tira } from './estantes';
import { librosNuevos, type Libro } from './libros';

const GRANO = 2; // px por celda, como la onda del reproductor
const FILA = 174, PISO = 6, PASO = 198; // alto de una fila de libros, del estante y de una fila a la otra
const INCLINA = Math.tan((8.2 * Math.PI) / 180); // la itálica del logo

/* Cada lomo: sombra, base y luz. El estado se lee en el grano: leído lleno, por leer apenas insinuado. */
const TONOS = {
  claro: { leido: [['#1509a8', '#2413f0', '#4a3cfa'], ['#2413f0', '#4a3cfa', '#7f74ff'], ['#100a66', '#1509a8', '#2413f0']], leyendo: ['#7f74ff', '#a9a4ff', '#d6d3ff'] },
  oscuro: { leido: [['#2b1fc4', '#3626e8', '#5546ff'], ['#3626e8', '#5546ff', '#7f74ff'], ['#1509a8', '#2b1fc4', '#3626e8']], leyendo: ['#7f74ff', '#a9a4ff', '#d6d3ff'] },
};

export function iniciarBiblioteca(libros: Libro[]) {
  const caja = document.querySelector<HTMLElement>('.estantes');
  if (!caja) return;
  const raiz = document.documentElement;
  const ruido = Uint8Array.from(atob(BLUE_NOISE), (c) => c.charCodeAt(0));
  const lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d')!;
  const hechas = new Map<string, string>();

  /** Pinta celda por celda y devuelve la imagen a tamaño real, para que ningún grano se estire. */
  function tramar(w: number, h: number, color: (x: number, y: number, r: number) => string | undefined) {
    lienzo.width = w;
    lienzo.height = h;
    for (let y = 0; y < h / GRANO; y++) for (let x = 0; x < w / GRANO; x++) {
      const c = color(x, y, ruido[(y & 63) * 64 + (x & 63)]! / 256);
      if (c) { ctx.fillStyle = c; ctx.fillRect(x * GRANO, y * GRANO, GRANO, GRANO); }
    }
    return `url(${lienzo.toDataURL()})`;
  }

  function lomo(clase: string, tono: number, w: number, h: number) {
    const tema = raiz.dataset.tema === 'oscuro' ? 'oscuro' : 'claro', clave = [tema, clase, tono, w, h].join();
    const hecha = hechas.get(clave);
    if (hecha) return hecha;
    const css = getComputedStyle(raiz), cols = w / GRANO, filas = h / GRANO;
    const paleta = clase === 'leyendo' ? TONOS[tema].leyendo : TONOS[tema].leido[tono]!;
    const borde = css.getPropertyValue('--c2').trim(), motas = css.getPropertyValue('--c1').trim();
    const corre = clase === 'leyendo' ? Math.ceil(filas * INCLINA) : 0; // recostado: cada fila se corre celdas enteras
    const imagen = tramar(w + corre * GRANO, h, (cx, y, r) => {
      const x = cx - Math.round((filas - 1 - y) * (corre / filas));
      if (x < 0 || x >= cols) return undefined;
      if (clase === 'quiero') {
        if (!x || !y || x === cols - 1 || y === filas - 1) return borde;
        return r < 0.16 ? motas : undefined;
      }
      if (y === 6 || y === 8 || y === filas - 8) return paleta[2]; // los filetes de la encuadernación
      const u = (x + 0.5) / cols, luz = 1 - Math.abs(u - 0.2) * 5, sombra = (u - 0.62) * 2.2;
      return luz > r ? paleta[2] : sombra > r ? paleta[0] : paleta[1];
    });
    hechas.set(clave, imagen);
    return imagen;
  }

  function vestir() {
    const madera = getComputedStyle(raiz).getPropertyValue('--c2').trim();
    const piso = tramar(128, PASO, (_, y, r) => {
      const d = (y * GRANO - FILA) / PISO;
      return d >= 0 && d < 1 && r > d * 0.8 ? madera : undefined;
    });
    for (const estante of caja!.querySelectorAll<HTMLElement>('.lomos')) {
      estante.style.backgroundImage = piso;
      const clase = estante.closest('.estante')!.classList[1]!;
      for (const l of estante.querySelectorAll<HTMLElement>('.lomo')) {
        const w = parseInt(l.style.getPropertyValue('--w')), h = parseInt(l.style.getPropertyValue('--h'));
        l.querySelector<HTMLElement>('.tapa')!.style.backgroundImage = lomo(clase, Number(l.dataset.tono), w, h);
      }
    }
  }

  /** Lo que comparte una ficha: un estante, o la tira entera. */
  const mueble = (l: HTMLElement) => (l.closest<HTMLElement>('.tira') ?? l.closest<HTMLElement>('.estante'))!;

  function elegir(nuevo: HTMLElement, foco = false) {
    const estante = mueble(nuevo);
    const antes = estante.querySelector<HTMLElement>('[aria-selected="true"]');
    if (antes !== nuevo) {
      antes?.setAttribute('aria-selected', 'false');
      if (antes) antes.tabIndex = -1;
      nuevo.setAttribute('aria-selected', 'true');
      nuevo.tabIndex = 0;
      estante.querySelector('.ficha')!.innerHTML = ficha(libros[Number(nuevo.dataset.i)]!);
    }
    if (!foco) return;
    if (nuevo.offsetTop > PASO * 3 - 40) abrirTodo(estante);
    nuevo.focus();
  }

  const opcion = (e: Event) => (e.target as Element).closest<HTMLElement>('[role="option"]');
  let tecla = -1e4; // al correr el estante con las flechas, pasa por abajo de un mouse que está quieto
  caja.addEventListener('pointerover', (e) => { const l = opcion(e); if (l && e.pointerType === 'mouse' && e.timeStamp - tecla > 400) elegir(l); });
  caja.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.todos')) return abrirTodo((e.target as Element).closest<HTMLElement>('.estante')!);
    const l = opcion(e);
    if (!l) return;
    elegir(l);
    // Con el dedo, tocar solo muestra el libro: el enlace está en la ficha.
    const url = enlace(libros[Number(l.dataset.i)]!);
    if (url && (e as PointerEvent).pointerType === 'mouse') location.href = url;
  });
  caja.addEventListener('keydown', (e) => {
    const l = opcion(e);
    if (!l) return;
    const todos = [...mueble(l).querySelectorAll<HTMLElement>('[role="option"]')], i = todos.indexOf(l);
    const url = enlace(libros[Number(l.dataset.i)]!);
    const a = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: todos.length - 1 } as Record<string, number>)[e.key];
    if (a !== undefined) { e.preventDefault(); tecla = e.timeStamp; if (todos[a]) elegir(todos[a], true); }
    else if (e.key === 'Enter' && url) location.href = url;
  });

  /* Una biblioteca larga muestra tres filas hasta que la abren. */
  function abrirTodo(estante: HTMLElement) {
    estante.classList.remove('largo');
    estante.querySelector<HTMLElement>('.todos')!.hidden = true;
  }
  function acortar() {
    for (const e of caja!.querySelectorAll<HTMLElement>('.estante')) {
      const largo = e.querySelector<HTMLElement>('.lomos')!.scrollHeight > PASO * 3 + 20, boton = e.querySelector<HTMLElement>('.todos');
      if (boton) { boton.hidden = !largo; e.classList.toggle('largo', largo); }
    }
  }

  new MutationObserver(vestir).observe(raiz, { attributeFilter: ['data-tema'] });
  vestir();
  acortar();
  librosNuevos(libros).then((hoy) => {
    if (!hoy) return;
    libros = hoy;
    caja.innerHTML = (caja.dataset.tira === undefined ? estantes : tira)(libros);
    vestir();
    acortar();
  });
}
