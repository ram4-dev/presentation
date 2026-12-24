import { BLUE_NOISE } from '../brand/bitmaps';
import { minutos, temas } from '../data/musica';
import { alCambiar, alPisar, bloqueado, despertar, encender, encendido, enUso, marcar, motor, soltar, usar } from './sonido';

const CELDA = 2;
const BAJITO = 0.35;

export function iniciarMusica() {
  const caja = document.querySelector<HTMLElement>('.reproductor');
  const boton = caja?.querySelector<HTMLButtonElement>('.tocar');
  const lienzo = caja?.querySelector('canvas');
  const barra = caja?.querySelector('input');
  const titulo = caja?.querySelector('.titulo');
  const tiempo = caja?.querySelector('.tiempo');
  const ctx = lienzo?.getContext('2d');
  if (!caja || !boton || !lienzo || !barra || !titulo || !tiempo || !ctx) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const ruido = Uint8Array.from(atob(BLUE_NOISE), (c) => c.charCodeAt(0));

  const audio = new Audio();
  audio.preload = 'none';
  let actual = 0, desde = 0, quiere = false, entro = 0;
  // Arranca sola, salvo que la hayan pausado en esta misma visita.
  let arranca = true;
  try { arranca = sessionStorage.getItem('musica') !== 'no'; } catch { /* navegación privada */ }
  const recordar = (si: boolean) => { try { sessionStorage.setItem('musica', si ? 'si' : 'no'); } catch { /* navegación privada */ } };
  let volumen: GainNode | undefined, oido: AnalyserNode | undefined, bandas = new Uint8Array(0);
  const tema = () => temas[actual]!;
  // Antes de cargar, la posición es la que se eligió en la barra.
  const donde = () => (audio.readyState ? audio.currentTime : desde);

  function conectar() {
    if (volumen) return;
    const m = motor();
    volumen = m.createGain();
    volumen.gain.value = 0;
    oido = m.createAnalyser();
    oido.fftSize = 512;
    oido.smoothingTimeConstant = 0.72;
    bandas = new Uint8Array(oido.frequencyBinCount);
    m.createMediaElementSource(audio).connect(volumen).connect(oido).connect(m.destination);
  }

  function elegir(i: number, segundo = 0) {
    actual = (i + temas.length) % temas.length;
    desde = segundo;
    audio.src = tema().archivo;
    titulo!.textContent = tema().titulo;
    barra!.max = String(Math.round(tema().dura));
    barra!.setAttribute('aria-label', `Seek in ${tema().titulo}`);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: tema().titulo, artist: 'RAM4', artwork: [{ src: '/og.jpg', sizes: '1200x630', type: 'image/jpeg' }] });
    }
    rotular();
  }

  /** El volumen siempre se mueve de a poco: la música entra, no aparece. */
  function nivel(v: number, espera = 0, suave = 0.6) {
    if (!volumen) return;
    const ya = motor().currentTime;
    volumen.gain.cancelScheduledValues(ya);
    volumen.gain.setTargetAtTime(v, ya + espera, suave);
  }
  function tocar() {
    if (!quiere) entro = performance.now();
    quiere = true;
    encender(true); // apretar play también saca el silencio
    conectar();
    usar('musica');
    despertar();
    nivel(BAJITO, enUso('logo') ? 2.8 : 0); // si está sonando el logo, espera a que termine
    if (!audio.src) elegir(actual, desde);
    audio.play().then(() => { arranca = false; }).catch((e: DOMException) => { if (e.name !== 'AbortError') parar(); });
    rotular();
  }
  function parar() {
    quiere = false;
    audio.pause();
    soltar('musica');
    rotular();
  }
  const alternar = () => { arranca = false; recordar(!quiere); if (quiere) parar(); else tocar(); };
  const siguiente = (paso = 1) => { arranca = false; recordar(true); elegir(actual + paso); tocar(); };
  function ir(segundo: number) {
    desde = Math.max(0, Math.min(tema().dura - 0.5, segundo));
    if (audio.readyState) audio.currentTime = desde;
    decir();
  }

  function decir() {
    const s = donde();
    tiempo!.textContent = `${minutos(s)} / ${minutos(tema().dura)}`;
    barra!.value = String(Math.round(s));
    barra!.setAttribute('aria-valuetext', `${minutos(s)} of ${minutos(tema().dura)}`);
  }
  function rotular() {
    caja!.classList.toggle('suena', quiere);
    boton!.setAttribute('aria-label', `${quiere ? 'Pause' : 'Play'} ${tema().titulo}`);
    decir();
    andar();
  }

  audio.addEventListener('loadedmetadata', () => { if (desde) audio.currentTime = desde; });
  audio.addEventListener('timeupdate', decir);
  audio.addEventListener('ended', () => { elegir(actual + 1); tocar(); });
  audio.addEventListener('pause', () => { if (quiere && !audio.ended && audio.readyState > 2 && !audio.seeking) parar(); }); // la pausa del teléfono o de los auriculares
  audio.addEventListener('error', () => { if (quiere) parar(); });
  boton.addEventListener('click', alternar);
  caja.querySelector('.sigue')?.addEventListener('click', () => siguiente());
  barra.addEventListener('input', () => ir(Number(barra.value)));
  // Tocar la onda en silencio la hace sonar desde ahí.
  barra.addEventListener('click', () => { if (!quiere) alternar(); });
  if ('mediaSession' in navigator) {
    const m = navigator.mediaSession;
    m.setActionHandler('play', () => { if (!quiere) alternar(); });
    m.setActionHandler('pause', () => { if (quiere) alternar(); });
    m.setActionHandler('nexttrack', () => siguiente());
    m.setActionHandler('previoustrack', () => siguiente(donde() > 3 ? 0 : -1));
  }

  /* El arranque: al cargar si el navegador deja; si no, con el primer clic o tecla. */
  const probar = () => { if (arranca && !quiere && encendido() && !document.hidden) tocar(); };
  alCambiar(() => {
    if (!encendido()) {
      if (quiere) { parar(); arranca = true; } // al sacar el silencio, sigue
    } else if (!bloqueado()) probar();
  });
  for (const que of ['pointerdown', 'keydown', 'click']) {
    document.addEventListener(que, (ev) => {
      if ((ev as PointerEvent).pointerType === 'touch' && que === 'pointerdown') return; // puede ser un scroll
      if (!(ev.target as Element).closest?.('.reproductor, .sonido, a')) probar();
    }, { passive: true });
  }
  if (arranca && encendido() && !document.hidden) motor();
  alPisar(() => {
    if (!quiere) return;
    nivel(performance.now() - entro < 1200 ? 0 : BAJITO * 0.25, 0, 0.05);
    volumen?.gain.setTargetAtTime(BAJITO, motor().currentTime + 3, 0.6);
  });
  marcar(() => {
    const { bpm, baila } = tema(), s = audio.currentTime;
    return quiere && !audio.paused && bpm && s >= baila[0]! && s < baila[1]! ? (s * bpm) / 60 : -1;
  });

  /* La onda: una celda por píxel, con el borde tramado. */
  let cols = 0, alto = 0, imagen: ImageData | undefined, colores: number[][] = [], bajo = -1;
  function pintarTema() {
    const css = getComputedStyle(document.documentElement);
    colores = ['--c1', '--c2', '--c3', '--act', '--ink'].map((v) => {
      const h = css.getPropertyValue(v).trim();
      return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    });
  }
  function medir() {
    cols = Math.floor(lienzo!.clientWidth / CELDA);
    alto = Math.floor(lienzo!.clientHeight / CELDA);
    if (!cols || !alto) return;
    lienzo!.width = cols;
    lienzo!.height = alto;
    imagen = ctx!.createImageData(cols, alto);
  }
  function dibujar() {
    if (!imagen) return;
    const { onda, dura } = tema(), aca = (donde() / dura) * cols, medio = (alto - 1) / 2;
    const viva = quiere && !quieto.matches && !!oido;
    if (viva) oido!.getByteFrequencyData(bandas);
    imagen.data.fill(0);
    for (let x = 0; x < cols; x++) {
      const p = (x / cols) * (onda.length - 1), i = Math.floor(p);
      const a = parseInt(onda[i]!, 36) / 35, b = parseInt(onda[i + 1] ?? onda[i]!, 36) / 35;
      let amp = 0.07 + 0.75 * (a + (b - a) * (p - i));
      if (viva) {
        // Cerca de donde suena, la onda se mueve con el espectro: graves en el centro, agudos a los lados.
        const d = Math.abs(x - aca) / cols, cerca = Math.exp(-((d / 0.3) ** 2));
        amp += cerca * ((bandas[Math.min(bandas.length - 1, 1 + Math.floor(d * 150))]! / 255) * 1.05 - amp * 0.75);
      }
      const ya = x < aca, cursor = bajo >= 0 && x === bajo;
      for (let y = 0; y < alto; y++) {
        const v = Math.abs(y - medio) / (alto / 2);
        const r = ruido[(y & 63) * 64 + (x & 63)]! / 256;
        const adentro = v < amp * (0.62 + 0.5 * r) || (v * alto < 1 && !cursor);
        if (!adentro && !cursor) continue;
        const c = cursor ? 4 : ya ? (v > amp * (0.35 + r * 0.5) ? 2 : 3) : (v > amp * (0.3 + r * 0.5) ? 0 : 1);
        const k = (y * cols + x) * 4, color = colores[c]!;
        imagen.data[k] = color[0]!; imagen.data[k + 1] = color[1]!; imagen.data[k + 2] = color[2]!; imagen.data[k + 3] = cursor && !adentro ? 90 : 255;
      }
    }
    ctx!.putImageData(imagen, 0, 0);
  }

  let cuadro = 0, antes = 0, visible = false;
  function paso(ms: number) {
    cuadro = 0;
    if (quiere && visible && !document.hidden) cuadro = requestAnimationFrame(paso);
    if (quiere && ms - antes < (quieto.matches ? 240 : 30)) return;
    antes = ms;
    dibujar();
  }
  function andar() { if (!cuadro) cuadro = requestAnimationFrame(paso); }

  barra.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    bajo = Math.floor((ev.clientX - lienzo.getBoundingClientRect().left) / CELDA);
    andar();
  });
  barra.addEventListener('pointerleave', () => { bajo = -1; andar(); });
  new ResizeObserver(() => { medir(); dibujar(); }).observe(lienzo);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; if (visible) andar(); }).observe(lienzo);
  new MutationObserver(() => { pintarTema(); dibujar(); }).observe(document.documentElement, { attributeFilter: ['data-tema'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (arranca && encendido()) { motor(); if (!bloqueado()) probar(); }
    andar();
  });
  pintarTema();
  // El permiso pudo llegar antes que este código: en ese caso ya no hay aviso que esperar.
  if (!bloqueado()) probar();
}
