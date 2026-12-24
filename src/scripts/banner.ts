import { createTimer, type Timer } from 'animejs';
import { BLUE_NOISE, LETRAS } from '../brand/bitmaps';
import { crearPolvo } from './polvo';
import { alCambiar, bloqueado, despertar, encender, encendido, motor, pisar, soltar, sonando, usar } from './sonido';

/*
 * La animación original del logo ("un solo tajo"), calcada en vivo. Todas las medidas y
 * los tiempos salen de ese video de 1920x1080 a 60 cuadros. El grano, la palabra y la luz
 * van en WebGL, una celda por píxel; el tajo, las chispas y los trazos, en un lienzo encima.
 */
const PX = 4; // cada celda son 4 px del video
const LOGO = { x: 63.256, y: 84.995, w: 349.157 }; // el botón del logo, en celdas del video
const PALABRA = { x: 68, y: 87, w: 244, h: 84 };
const SVG = { escala: 0.7922, x: 177.57, y: -180.22 }; // del trazo al video
const PUNTA = { x: 1645, y: 448 }; // donde termina el 4 y brilla la estrella
const DURA = 3200;
const tajo = (x: number) => 674 - 0.155 * (x - 190);

/** Interpola una tabla [tiempo, valor, tiempo, valor…]. */
const seguir = (t: number, ...k: number[]) => {
  if (t <= k[0]!) return k[1]!;
  for (let i = 2; i < k.length; i += 2) {
    if (t <= k[i]!) return k[i - 1]! + ((k[i + 1]! - k[i - 1]!) * (t - k[i - 2]!)) / (k[i]! - k[i - 2]!);
  }
  return k.at(-1)!;
};
const entre = (t: number, a: number, b: number) => t >= a && t < b;

const FRAGMENTO = `
precision highp float;
uniform sampler2D ruido, letras;
uniform vec2 tam, org, arriba, abajo, calado, brillo;
uniform float vivo, titila, grano, reloj, noche, banda, flash, cursor, hasta, borde;
uniform vec3 puntero;

float azar(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nube(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
}
float corte(float x) { return 175.86 - 0.155 * x; }
float parado(vec2 v) { return v.x - (170.0 - v.y) * 0.1446; } // deshace la inclinación de la itálica
bool alto(vec2 v) { return v.y >= 87.0 && v.y < 170.0; }
bool letra(vec2 v) {
  vec2 i = v - vec2(${PALABRA.x}.0, ${PALABRA.y}.0);
  if (i.x < 0.0 || i.y < 0.0 || i.x >= ${PALABRA.w}.0 || i.y >= ${PALABRA.h}.0) return false;
  return texture2D(letras, i / vec2(${PALABRA.w}.0, ${PALABRA.h}.0)).r > 0.5;
}

void main() {
  vec2 px = vec2(floor(gl_FragCoord.x) + 0.5, tam.y - floor(gl_FragCoord.y) - 0.5);
  vec2 v = px - org;
  float r = texture2D(ruido, px / 64.0).r * 0.996;

  // Nubes: diagonales anchas que derivan, con un pase más fino encima.
  vec2 g = px * grano;
  float n = nube(vec2(g.x / 74.0 + g.y / 92.0 + reloj, g.y / 38.0 - g.x / 150.0 - reloj * 0.6)) * 0.72
    + nube(vec2(g.x / 31.0 - reloj * 0.8, g.y / 24.0 + g.x / 90.0 + 40.0)) * 0.28;
  float caida = (tam.y - px.y) / borde;
  if (caida < 1.15 && caida + (n - 0.5) * 0.5 < r * 1.06) discard;

  vec2 d = (px - puntero.xy) * grano;
  float luz = exp(-dot(d, d) / 420.0) * puntero.z;
  float nivel = clamp(floor(min((n - 0.31) * 4.6, 2.0 - luz) + luz * 1.9 + r), 0.0, 3.0);

  // La luz vuelve desde el tajo hacia afuera.
  float osc = noche;
  if (banda > 0.0 && abs(v.y - corte(v.x)) + (r - 0.5) * 16.0 < banda) osc = 0.0;

  vec3 azul = nivel < 1.0 ? vec3(0.141, 0.075, 0.941) : nivel < 2.0 ? vec3(0.212, 0.161, 0.961) : nivel < 3.0 ? vec3(0.263, 0.212, 0.984) : vec3(0.388, 0.345, 1.0);
  vec3 negro = nivel < 1.0 ? vec3(0.043, 0.024, 0.137) : nivel < 2.0 ? vec3(0.051, 0.039, 0.235) : vec3(0.071, 0.047, 0.298);
  // Terminada la animación el fondo se granula: puntos claros y oscuros que titilan, más rápido donde pasa el mouse.
  if (vivo > 0.0 && r <= vivo) {
    float g = fract(r + titila * 0.13 + luz * 2.5);
    float s = clamp((n - 0.31) * 4.6, 0.0, 2.0);
    float v = floor(s * 1.05 + luz * 1.4 - 1.05 + g * 2.6);
    azul = v < 0.0 ? vec3(0.106, 0.047, 0.776) : v < 1.0 ? vec3(0.141, 0.075, 0.941) : v < 2.0 ? vec3(0.231, 0.176, 0.965) : v < 3.0 ? vec3(0.310, 0.255, 0.988) : vec3(0.388, 0.345, 1.0);
  }
  vec3 fondo = mix(azul, negro, osc);
  if (flash > 0.5) fondo = vec3(0.851, 0.843, 0.996);
  vec3 color = fondo;

  // La palabra, partida en dos por el tajo mientras dura el corte.
  vec2 a = v - arriba, b = v - abajo, p = a;
  bool es = letra(a) && a.y < corte(a.x);
  if (!es && letra(b) && b.y >= corte(b.x)) { es = true; p = b; }
  if (es && parado(p) < hasta) {
    float tono = clamp(floor((p.y - 87.0) * 0.0455 + luz * 2.6 + r), 0.0, 3.0); // la luz también las aclara: siempre se despegan del fondo
    vec3 lila = tono < 1.0 ? vec3(0.416, 0.373, 0.976) : tono < 2.0 ? vec3(0.498, 0.463, 0.984) : tono < 3.0 ? vec3(0.580, 0.553, 0.992) : vec3(0.663, 0.643, 1.0);
    vec3 lilaNoche = tono < 1.0 ? vec3(0.318, 0.310, 0.525) : tono < 2.0 ? vec3(0.435, 0.420, 0.690) : tono < 3.0 ? vec3(0.545, 0.522, 0.827) : vec3(0.663, 0.643, 1.0);
    color = mix(lila, lilaNoche, osc);
    if (parado(p) >= brillo.x) color = mix(color, vec3(0.859, 0.847, 1.0), brillo.y); // recién escrita
    if (flash > 0.5) color = tono < 1.0 ? vec3(0.525, 0.482, 0.969) : tono < 2.0 ? vec3(0.400, 0.353, 0.965) : tono < 3.0 ? vec3(0.259, 0.212, 0.941) : vec3(0.141, 0.075, 0.941);
  }
  // El cursor: primero la letra calada en un bloque, después el bloque entero al lado.
  float u = parado(v);
  if (calado.y > 0.0 && alto(v) && u >= calado.x && u < calado.y && !letra(v)) color = vec3(0.663, 0.643, 1.0);
  if (cursor > 0.0 && alto(v) && u >= cursor && u < cursor + 41.0) color = vec3(1.0);
  gl_FragColor = vec4(color, 1.0);
}`;

type Punto = { x: number; y: number; cuando: number; l: number };

export function iniciarBanner() {
  const banner = document.getElementById('banner');
  const [lienzo, encima] = banner?.querySelectorAll('canvas') ?? [];
  const logo = banner?.querySelector<HTMLButtonElement>('.logo');
  const trazo = banner?.querySelector<SVGSVGElement>('.trazo');
  if (!banner || !lienzo || !encima || !logo || !trazo) return;
  const gl = lienzo.getContext('webgl', { alpha: true, antialias: false, depth: false });
  const ctx = encima.getContext('2d');
  const sinCanvas = () => { banner.classList.add('fija'); trazo.dataset.listo = ''; };
  if (!gl || !ctx) return sinCanvas();

  const programa = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.bindAttribLocation(programa, 0, 'p');
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return sinCanvas();
  gl.useProgram(programa);
  const triangulo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangulo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const bits = bytes(LETRAS);
  const palabra = Uint8Array.from({ length: PALABRA.w * PALABRA.h }, (_, i) => ((bits[i >> 3]! >> (7 - (i & 7))) & 1) * 255);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  ([['ruido', 64, 64, bytes(BLUE_NOISE), gl.REPEAT], ['letras', PALABRA.w, PALABRA.h, palabra, gl.CLAMP_TO_EDGE]] as const).forEach(([nombre, w, h, datos, repite], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repite);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repite);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, datos);
    gl.uniform1i(gl.getUniformLocation(programa, nombre), i);
  });
  const u = Object.fromEntries(['tam', 'org', 'arriba', 'abajo', 'calado', 'brillo', 'vivo', 'titila', 'grano', 'reloj', 'noche', 'banda', 'flash', 'cursor', 'hasta', 'borde', 'puntero']
    .map((n) => [n, gl.getUniformLocation(programa, n)])) as Record<string, WebGLUniformLocation | null>;
  const uno = (n: string, a: number) => gl.uniform1f(u[n]!, a);
  const dos = (n: string, a: number, b: number) => gl.uniform2f(u[n]!, a, b);

  const polvo = crearPolvo(gl, palabra, PALABRA.w);
  gl.useProgram(programa);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const puntero = { x: 0, y: 0, tx: 0, ty: 0, fuerza: 0, meta: 0 };
  let vivo = 0, celda = 1.65, orgX = 0, orgY = 0, cols = 0, filas = 0, dpr = 1, izq = 0, arr = 0;

  function medir() {
    if (!banner!.clientWidth) return;
    dpr = window.devicePixelRatio || 1;
    // Celdas de píxeles enteros cuando la pantalla da; si no, la medida justa.
    const libre = Math.min(576, banner!.clientWidth - 48) / LOGO.w, real = Math.round(libre * dpr);
    celda = real && Math.abs(real / (libre * dpr) - 1) < 0.1 ? real / dpr : libre;
    banner!.style.setProperty('--celda', `${celda}px`);
    const b = banner!.getBoundingClientRect(), l = logo!.getBoundingClientRect();
    const cx = (l.left - b.left) / celda, cy = (l.top - b.top) / celda;
    orgX = Math.ceil(cx) - Math.round(LOGO.x);
    orgY = Math.ceil(cy) - Math.round(LOGO.y);
    izq = (cx - Math.ceil(cx)) * celda;
    arr = (cy - Math.ceil(cy)) * celda;
    cols = Math.ceil((b.width - izq) / celda);
    filas = Math.ceil((b.height - arr) / celda);
    lienzo!.width = cols;
    lienzo!.height = filas;
    lienzo!.style.cssText = `left:${izq}px;top:${arr}px;width:${cols * celda}px;height:${filas * celda}px`;
    encima!.width = Math.round(b.width * Math.min(2, dpr));
    encima!.height = Math.round(b.height * Math.min(2, dpr));
    gl!.viewport(0, 0, cols, filas);
    dos('tam', cols, filas);
    dos('org', orgX, orgY);
    uno('grano', celda / 4);
    uno('borde', Math.max(10, 56 / celda));
  }

  /* Los cuatro trazos, en puntos: cada uno sabe en qué momento le pasa la punta. */
  const TRAZOS = [[2.303, 0.165], [2.32, 0.18], [2.337, 0.2], [2.355, 0.212]] as const;
  const trazos = [...trazo.querySelectorAll('path')].map((path, i) => {
    const largo = path.getTotalLength(), n = Math.ceil(largo / 9), [desde, dura] = TRAZOS[i]!;
    const avance = (q: number) => (q + q * q * (3 - 2 * q)) / 2;
    let q = 0;
    return Array.from({ length: n + 1 }, (_, k): Punto => {
      const p = path.getPointAtLength((largo * k) / n);
      while (q < 1 && avance(q) < k / n) q += 0.004;
      return { x: p.x * SVG.escala + SVG.x, y: p.y * SVG.escala + SVG.y, cuando: desde + Math.min(1, q) * dura, l: (largo * SVG.escala * k) / n };
    });
  });

  type Chispa = { x: number; y: number; vx: number; vy: number; de: number; vida: number; t: number };
  let chispas: Chispa[] = [];
  const tirar = () => {
    const ancho = (cols * PX), desde = -orgX * PX, r = Math.random;
    const una = (de: number, i: number, n: number): Chispa => {
      const x = desde + ((i + r()) / n) * ancho;
      return { x, y: tajo(x) + (r() - 0.5) * 26, vx: (r() - 0.35) * 260, vy: (r() - 0.62) * 260, de, vida: 0.3 + r() * 0.7, t: r() < 0.45 ? 4 : r() < 0.5 ? 8 : 12 };
    };
    const n = Math.round(ancho / 26);
    chispas = [...Array.from({ length: n }, (_, i) => una(1.925, i, n)), ...Array.from({ length: n }, (_, i) => ({ ...una(2.345, i, n), vy: (r() - 0.45) * 120 }))];
  };

  function pintarEncima(t: number) {
    const W = encima!.width, H = encima!.height, k = (celda / PX) * (W / banner!.clientWidth);
    const ox = (izq + orgX * celda) * (W / banner!.clientWidth), oy = (arr + orgY * celda) * (W / banner!.clientWidth);
    ctx!.setTransform(1, 0, 0, 1, 0, 0);
    ctx!.clearRect(0, 0, W, H);
    if (t >= DURA / 1000) return;

    const x0 = -ox / k, x1 = (W - ox) / k;
    const linea = (c: CanvasRenderingContext2D) => {
      const flash = entre(t, 1.883, 1.933);
      const g = seguir(t, 1.883, 26, 1.933, 23, 1.967, 18, 2, 15, 2.05, 10, 2.1, 6, 2.15, 4, 2.2, 2.4, 2.3, 2, 2.4, 0.8);
      if (t < 1.883 || t > 2.4) return;
      const hasta = x0 + (x1 - x0) * seguir(t, 1.883, 0.45, 1.9, 1, 1.916, 1.6);
      const w = g / 2, fin = Math.min(x1, hasta), punta = Math.max(0, Math.min(1, (hasta - fin) / ((x1 - x0) * 0.6)));
      c.globalAlpha = seguir(t, 2.3, 1, 2.4, 0);
      c.fillStyle = flash ? '#08070F' : '#fff';
      c.beginPath();
      c.moveTo(x0, tajo(x0) - w); c.lineTo(fin, tajo(fin) - w * punta); c.lineTo(fin, tajo(fin) + w * punta); c.lineTo(x0, tajo(x0) + w);
      c.fill();
      c.globalAlpha = 1;
    };
    const rayas = (c: CanvasRenderingContext2D) => {
      c.strokeStyle = '#fff';
      c.lineCap = 'round';
      for (const puntos of trazos) {
        let fin = 0;
        while (fin < puntos.length && puntos[fin]!.cuando <= t) fin++;
        if (fin < 2) continue;
        const cola = 110 * (1 - Math.min(1, Math.max(0, t - puntos.at(-1)!.cuando) / 0.05));
        for (let i = 1; i < fin; i++) {
          const a = puntos[i - 1]!, b = puntos[i]!, edad = t - b.cuando;
          const afina = cola > 1 ? Math.min(1, (puntos[fin - 1]!.l - b.l) / cola + 0.06) : 1;
          c.lineWidth = Math.max(1.2, (12 + 13 * Math.exp(-edad / 0.055)) * afina);
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
      }
    };
    const estrella = (c: CanvasRenderingContext2D) => {
      const l = seguir(t, 2.55, 0, 2.567, 95, 2.6, 205, 2.65, 158, 2.717, 128, 2.783, 97, 2.883, 60, 3.06, 0);
      if (l < 2) return;
      c.save();
      c.translate(PUNTA.x, PUNTA.y);
      c.rotate(0.16);
      c.fillStyle = '#fff';
      for (let i = 0; i < 8; i++) {
        const largo = i % 2 ? l * 0.36 : i % 4 ? l * 0.94 : l * 1.08, a = 3 + l * 0.032;
        c.beginPath(); c.moveTo(0, -a); c.lineTo(largo, 0); c.lineTo(0, a); c.lineTo(-a, 0); c.fill();
        c.rotate(Math.PI / 4);
      }
      c.restore();
    };

    // Resplandor: un degradado a los lados del tajo, capas anchas y tenues sobre lo recién trazado, un halo en la estrella.
    const luz = seguir(t, 1.932, 0, 1.933, 1, 2, 0.72, 2.1, 0.3, 2.3, 0);
    if (luz > 0.01 && t >= 1.933) {
      const m = (x0 + x1) / 2, largo = x1 - x0;
      ctx!.setTransform(k, 0, 0, k, ox, oy);
      ctx!.translate(m, tajo(m));
      ctx!.rotate(Math.atan(-0.155));
      const g = ctx!.createLinearGradient(0, -190, 0, 190);
      for (const [en, alfa] of [[0, 0], [0.25, 0.05], [0.4, 0.17], [0.47, 0.42], [0.5, 0.8], [0.53, 0.42], [0.6, 0.17], [0.75, 0.05], [1, 0]] as const) g.addColorStop(en, `rgba(214,211,255,${alfa * luz})`);
      ctx!.fillStyle = g;
      ctx!.fillRect(-largo, -190, largo * 2, 380);
    }
    const brasa = seguir(t, 2.3, 0, 2.34, 0.8, 2.5, 1, 2.6, 0.7, 2.75, 0);
    ctx!.setTransform(k, 0, 0, k, ox, oy);
    if (brasa > 0.01) {
      ctx!.lineCap = ctx!.lineJoin = 'round';
      for (const puntos of trazos) {
        const frescos = puntos.filter((p) => p.cuando <= t && t - p.cuando < 0.17);
        if (frescos.length < 2) continue;
        ctx!.beginPath();
        frescos.forEach((p, i) => (i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y)));
        for (let w = 34; w <= 190; w *= 1.21) {
          ctx!.lineWidth = w;
          ctx!.strokeStyle = `rgba(206,202,255,${(brasa * 4.6) / (w + 6)})`;
          ctx!.stroke();
        }
      }
    }
    const brillaPunta = seguir(t, 2.54, 0, 2.6, 1, 2.75, 0.45, 3, 0);
    if (brillaPunta > 0.01) {
      const g = ctx!.createRadialGradient(PUNTA.x, PUNTA.y, 0, PUNTA.x, PUNTA.y, 170);
      for (const [en, alfa] of [[0, 0.75], [0.12, 0.42], [0.35, 0.16], [0.65, 0.05], [1, 0]] as const) g.addColorStop(en, `rgba(214,211,255,${alfa * brillaPunta})`);
      ctx!.fillStyle = g;
      ctx!.fillRect(PUNTA.x - 170, PUNTA.y - 170, 340, 340);
    }

    ctx!.setTransform(k, 0, 0, k, ox, oy);
    // El guiño que avisa.
    const g = seguir(t, 1.7, 0, 1.8, 1, 1.835, 0);
    if (g > 0.02 && t < 1.84) {
      ctx!.fillStyle = '#fff';
      ctx!.fillRect(194 - 34 * g, 672, 68 * g, 3);
      ctx!.fillRect(192.5, 673.5 - 26 * g * g, 3, 52 * g * g);
    }
    linea(ctx!);
    for (const c of chispas) {
      const s = t - c.de;
      if (s < 0 || s > c.vida) continue;
      const x = c.x + c.vx * s, y = c.y + c.vy * s + 420 * s * s;
      ctx!.fillStyle = s > c.vida * 0.55 ? '#A9A4FF' : '#fff';
      if (entre(t, 1.883, 1.933)) continue;
      ctx!.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, c.t, c.t);
    }
    rayas(ctx!);
    estrella(ctx!);
  }

  /** Un cuadro. `t` son los segundos de la animación; sin animación, el logo terminado. */
  function dibujar(ms: number, dt: number, t = 99) {
    if (!cols || !filas) return;
    puntero.x += (puntero.tx - puntero.x) * Math.min(1, dt / 120);
    puntero.y += (puntero.ty - puntero.y) * Math.min(1, dt / 120);
    puntero.fuerza += (puntero.meta - puntero.fuerza) * Math.min(1, dt / 220);
    // Terminada la animación, la palabra la dibuja el polvo.
    const suelta = t === 99 && !quieto.matches && polvo;
    vivo = t < 99 ? 0 : quieto.matches ? 1 : Math.min(1, vivo + dt / 900);
    const titila = (ms / 1000) % 1000;
    uno('vivo', vivo);
    uno('titila', titila);
    gl!.uniform3f(u.puntero!, puntero.x, puntero.y, puntero.fuerza);
    uno('reloj', (ms / 1000) * 0.045);

    uno('hasta', suelta || t < 0.65 ? 0 : t < 0.833 ? 142 : t < 1.033 ? 209.5 : 999);
    dos('brillo', t < 0.833 ? 0 : t < 1.033 ? 142 : 209.5, t < 0.65 || t > 1.4 ? 0 : 0.95 * Math.exp(-(t - (t < 0.833 ? 0.65 : t < 1.033 ? 0.833 : 1.033)) / 0.055));
    if (entre(t, 0.6, 0.65)) dos('calado', 67, 138);
    else if (entre(t, 0.783, 0.833)) dos('calado', 146, 205);
    else if (entre(t, 0.983, 1.033)) dos('calado', 214, 306);
    else dos('calado', 0, 0);
    uno('cursor', t < 0.3 || entre(t, 0.5, 0.6) ? 70 : entre(t, 0.65, 0.783) ? 149 : entre(t, 0.833, 0.983) ? 216 : entre(t, 1.033, 1.283) ? 310 : 0);
    uno('noche', t > 2.62 ? 0 : seguir(t, 1.483, 0, 1.583, 1));
    uno('banda', t > 2.62 || t < 2.29 ? 0 : seguir(t, 2.29, 0, 2.3, 6, 2.317, 19, 2.333, 38, 2.35, 64, 2.367, 84, 2.383, 104, 2.62, 420));
    uno('flash', entre(t, 1.883, 1.933) ? 1 : 0);

    // Las dos mitades se separan a lo largo del tajo, con un temblor corto, y se cierran.
    const n = Math.floor((t - 1.883) * 60 + 0.5);
    const temblor = n >= 0 && n < 8 ? 15 * 0.82 ** n * (n % 2 ? -1 : 1) : 0;
    const abre = entre(t, 1.883, 2.39) ? seguir(t, 1.883, 24, 1.917, 36, 1.967, 41, 2, 44, 2.1, 49, 2.3, 56, 2.317, 48, 2.333, 33, 2.35, 13, 2.367, 3, 2.385, 0) : 0;
    const q = (a: number) => Math.round(a / PX);
    dos('arriba', q(temblor + abre), q(-temblor * 0.85 - abre * 0.43));
    dos('abajo', q(temblor - abre), q(-temblor * 0.85 + abre * 0.45));
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, triangulo);
    gl!.vertexAttribPointer(0, 2, gl!.FLOAT, false, 0, 0);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (suelta) {
      const marco = { cols, filas, x: orgX + PALABRA.x, y: orgY + PALABRA.y, grano: celda / 4, vivo, titila, puntero };
      suelta.mover(Math.min(0.05, dt / 1000), marco);
      suelta.dibujar(marco);
      gl!.useProgram(programa);
    }
  }

  /*
   * El sonido es la pista del video original. Arranca siempre en el punto justo de la animación,
   * aunque el permiso o el archivo lleguen tarde. Si el navegador no dejó sonar la primera pasada,
   * se repite entera con el primer clic, toque o tecla, caiga donde caiga.
   */
  const parlante = banner.querySelector<HTMLButtonElement>('.sonido');
  let pista: AudioBuffer | undefined, nodo: AudioBufferSourceNode | undefined, muda = false, espero = false, trabada = true, ultima = -1e4, bajada: Promise<void> | undefined;
  const rotular = () => {
    // Con movimiento reducido no hay animación que escuchar: tampoco aviso.
    const trabado = espero && encendido() && bloqueado() && !quieto.matches;
    banner.classList.toggle('mudo', !encendido());
    banner.classList.toggle('trabado', trabado);
    parlante?.setAttribute('aria-label', trabado ? 'Play the logo with sound' : encendido() ? 'Mute sound' : 'Unmute sound');
  };
  const callar = () => {
    if (!nodo) return;
    nodo.onended = null;
    nodo.stop();
    nodo = undefined;
    soltar('logo');
  };
  const acompanar = () => {
    if (nodo || !linea || t > DURA / 1000 || !encendido() || document.hidden || !pista || !sonando()) return;
    const m = motor();
    nodo = m.createBufferSource();
    nodo.buffer = pista;
    nodo.connect(m.destination);
    nodo.onended = () => { nodo = undefined; soltar('logo'); };
    nodo.start(0, t + (m.outputLatency || 0));
    muda = false;
    pisar();
  };
  const sonar = () => {
    callar();
    muda = true;
    if (!encendido()) return;
    const m = motor();
    usar('logo');
    bajada ??= fetch('/tajo.m4a').then((r) => r.arrayBuffer()).then((b) => m.decodeAudioData(b))
      .then((b) => { pista = b; acompanar(); }).catch(() => { bajada = undefined; });
  };
  alCambiar(() => {
    if (!encendido()) callar();
    rotular();
    acompanar();
    if (!trabada || bloqueado()) return;
    trabada = false; // recién ahora se puede sonar
    if (muda && t > DURA / 1000 && visible && encendido() && !quieto.matches) animar();
  });
  parlante?.addEventListener('click', () => {
    const trabado = encendido() && bloqueado();
    if (!trabado) encender(!encendido());
    if (!encendido()) return;
    despertar();
    if (t > DURA / 1000 && !quieto.matches) animar();
  });
  // El primer clic en cualquier lado da el permiso.
  const pedir = (ev: Event) => {
    if (!encendido() || !bloqueado() || quieto.matches || (ev.target as Element).closest?.('.sonido, a')) return;
    despertar();
  };
  for (const que of ['pointerdown', 'pointerup', 'keydown', 'click']) document.addEventListener(que, pedir, { capture: true, passive: true });
  document.addEventListener('click', (ev) => {
    if (!muda || !encendido() || t <= DURA / 1000 || !visible || quieto.matches) return;
    if ((ev.target as Element).closest('a, button, input, summary, [tabindex]') || !getSelection()?.isCollapsed) return;
    animar();
  });
  rotular();
  // Un instante para saber si el navegador deja sonar; si no, aparece el aviso.
  setTimeout(() => { espero = true; rotular(); }, 400);

  let linea: Timer | undefined, t = 99, turno = 0;
  function terminar() {
    t = 99;
    if (!nodo) soltar('logo');
    trazo!.dataset.listo = '';
    pintarEncima(99);
  }
  let porVer = false;
  function animar() {
    // En una pestaña de fondo no la ve nadie: espera a que la abran.
    if (document.hidden) { porVer = true; return; }
    linea?.cancel();
    ultima = performance.now();
    polvo?.juntar();
    delete trazo!.dataset.listo;
    trazo!.dataset.espera = '';
    tirar();
    t = 0;
    linea = undefined;
    sonar();
    andar();
    const este = ++turno;
    const empezar = () => {
      if (este !== turno) return;
      linea = createTimer({
        duration: DURA,
        onUpdate: (yo) => { t = yo.currentTime / 1000; },
        onComplete: () => { delete trazo!.dataset.espera; terminar(); },
      });
      acompanar();
    };
    // El cursor espera un instante a que baje el sonido, así arrancan juntos.
    if (pista || !bajada) empezar();
    else Promise.race([bajada, new Promise((listo) => { setTimeout(listo, 350); })]).then(empezar);
  }

  /* Bucle: a pleno mientras pasa algo, a 30 cuadros cuando solo titila el grano, detenido fuera de pantalla. */
  let cuadro = 0, antes = 0, visible = true;
  function paso(ms: number) {
    cuadro = requestAnimationFrame(paso);
    const dt = ms - antes, animando = t < 99;
    if (!animando && puntero.fuerza < 0.02 && !puntero.meta && !polvo?.agitado() && dt < 30) return;
    antes = ms;
    dibujar(ms, Math.min(dt, 100), t);
    if (animando) pintarEncima(t);
  }
  function andar() {
    cancelAnimationFrame(cuadro);
    if (quieto.matches) dibujar(24000, 0);
    else if (visible && !document.hidden) cuadro = requestAnimationFrame(paso);
  }

  medir();
  new ResizeObserver(() => { medir(); dibujar(quieto.matches ? 24000 : performance.now(), 0, t); }).observe(banner);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; andar(); }).observe(banner);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) callar();
    else if (porVer) { porVer = false; animar(); }
    else if (t < DURA / 1000 && encendido()) { usar('logo'); acompanar(); }
    andar();
  });
  quieto.addEventListener('change', () => {
    if (quieto.matches) { turno++; linea?.cancel(); delete trazo.dataset.espera; terminar(); }
    andar();
  });
  lienzo.addEventListener('webglcontextlost', () => { cancelAnimationFrame(cuadro); sinCanvas(); });

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    banner.addEventListener('pointermove', (ev) => {
      if (quieto.matches) return;
      const r = lienzo.getBoundingClientRect();
      puntero.tx = (ev.clientX - r.left) / celda;
      puntero.ty = (ev.clientY - r.top) / celda;
      if (puntero.fuerza < 0.02) { puntero.x = puntero.tx; puntero.y = puntero.ty; }
      puntero.meta = 1;
    });
    banner.addEventListener('pointerleave', () => { puntero.meta = 0; });
  }
  // Si el mismo clic ya la hizo arrancar al dar el permiso, no la corta.
  logo.addEventListener('click', () => { if (!quieto.matches && performance.now() - ultima > 600) animar(); });

  if (quieto.matches) terminar();
  else animar();
  andar();
  banner.classList.add('viva');
}
