import { BLUE_NOISE } from '../brand/bitmaps';

const CELDA = 3; // px de pantalla por grano
const ESTELA = 14;
const QUIETO_MS = 70; // sin mouse alcanza con ~14 cuadros por segundo

const COLORES = {
  claro: ['#f5f4ff', '#ebe9ff', '#e0ddff'],
  oscuro: ['#0f0e1a', '#171528', '#231f45'],
};

const FRAGMENTO = `
precision highp float;
uniform sampler2D ruido;
uniform vec2 tam;
uniform float t, sube;
uniform vec3 estela[${ESTELA}], color[3];

float azar(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float suave(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
}
float nubes(vec2 p) { return suave(p) * 0.55 + suave(p * 2.1 + 7.3) * 0.3 + suave(p * 4.3 + 1.7) * 0.15; }

void main() {
  vec2 px = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y);
  float luz = 0.0;
  vec2 corre = vec2(0.0);
  for (int i = 0; i < ${ESTELA}; i++) {
    vec2 d = px - estela[i].xy;
    float g = estela[i].z * exp(-dot(d, d) / 560.0);
    luz = max(luz, g);
    corre += d * g * 0.0012;
  }
  // El grano viaja con la página y se abre alrededor del mouse.
  vec2 p = (px + vec2(0.0, sube)) / 92.0 - corre;
  float n = nubes(p + vec2(t * 0.05, -t * 0.022) + 0.55 * suave(p * 0.8 - t * 0.04));
  float v = smoothstep(0.47, 0.92, n) * 1.2 + luz * (0.5 + 1.7 * n);
  float corte = texture2D(ruido, (px + 0.5) / 64.0).r * 0.96 + 0.03;
  float nivel = floor(v) + step(corte, fract(v));
  if (nivel < 1.0) discard;
  gl_FragColor = vec4(nivel < 2.0 ? color[0] : nivel < 3.0 ? color[1] : color[2], 1.0);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function iniciarFondo() {
  const lienzo = document.querySelector<HTMLCanvasElement>('.fondo');
  const gl = lienzo?.getContext('webgl', { alpha: true, antialias: false, depth: false });
  if (!lienzo || !gl) return;

  const programa = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, Uint8Array.from(atob(BLUE_NOISE), (c) => c.charCodeAt(0)));
  const u = (n: string) => gl.getUniformLocation(programa, n);
  const donde = { tam: u('tam'), t: u('t'), sube: u('sube'), estela: u('estela'), color: u('color') };

  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const estela = new Float32Array(ESTELA * 3);
  const mouse = { x: 0, y: 0, meta: 0 };
  let t = 40, antes = 0, reloj = 0, cuadro = 0, viva = false;

  const medir = () => {
    const w = Math.ceil(innerWidth / CELDA), h = Math.ceil(innerHeight / CELDA);
    lienzo.style.width = `${w * CELDA}px`;
    lienzo.style.height = `${h * CELDA}px`;
    if (w === lienzo.width && h === lienzo.height) return;
    lienzo.width = w;
    lienzo.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(donde.tam, w, h);
  };
  const vestir = () => gl.uniform3fv(donde.color, COLORES[raiz.dataset.tema === 'oscuro' ? 'oscuro' : 'claro'].flatMap(rgb));
  const dibujar = () => {
    gl.uniform1f(donde.t, t);
    gl.uniform1f(donde.sube, Math.round((scrollY * 0.35) / CELDA));
    gl.uniform3fv(donde.estela, estela);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const paso = (ms: number) => {
    cuadro = 0;
    const dt = Math.min(0.1, antes ? (ms - antes) / 1000 : 0.016);
    antes = ms;
    t += dt;
    // Cada punto sigue al anterior: el primero va pegado al mouse, el último llega tarde.
    let x = mouse.x, y = mouse.y;
    viva = mouse.meta > 0;
    for (let i = 0; i < ESTELA; i++) {
      const k = 1 - Math.exp(-dt * (i ? 26 : 34)), j = i * 3;
      estela[j]! += (x - estela[j]!) * k;
      estela[j + 1]! += (y - estela[j + 1]!) * k;
      const meta = mouse.meta * (1 - i / ESTELA);
      estela[j + 2]! += (meta - estela[j + 2]!) * (1 - Math.exp(-dt * (meta ? 9 : 2.6)));
      if (estela[j + 2]! > 0.01 && (i === 0 || Math.abs(x - estela[j]!) + Math.abs(y - estela[j + 1]!) > 0.3)) viva = true;
      x = estela[j]!;
      y = estela[j + 1]!;
    }
    dibujar();
    andar();
  };
  const andar = () => {
    clearTimeout(reloj);
    if (cuadro || document.hidden || quieto.matches) return;
    if (viva) cuadro = requestAnimationFrame(paso);
    else reloj = window.setTimeout(() => { cuadro ||= requestAnimationFrame(paso); }, QUIETO_MS);
  };

  addEventListener('pointermove', (e) => {
    if (quieto.matches) return;
    const nx = e.clientX / CELDA, ny = e.clientY / CELDA;
    if (!mouse.meta && estela[2]! < 0.05) for (let i = 0; i < ESTELA; i++) { estela[i * 3] = nx; estela[i * 3 + 1] = ny; }
    mouse.x = nx;
    mouse.y = ny;
    mouse.meta = 1;
    if (!viva) { viva = true; andar(); }
  }, { passive: true });
  const irse = () => { mouse.meta = 0; };
  raiz.addEventListener('pointerleave', irse);
  addEventListener('pointercancel', irse);
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') irse(); });
  addEventListener('blur', irse);
  addEventListener('scroll', () => { if (!viva) dibujar(); }, { passive: true });
  addEventListener('resize', () => { medir(); dibujar(); });
  document.addEventListener('visibilitychange', () => { antes = 0; andar(); });
  quieto.addEventListener('change', () => { estela.fill(0); irse(); dibujar(); andar(); });
  new MutationObserver(() => { vestir(); dibujar(); }).observe(raiz, { attributeFilter: ['data-tema'] });
  lienzo.addEventListener('webglcontextlost', () => { clearTimeout(reloj); lienzo.remove(); });

  medir();
  vestir();
  dibujar();
  andar();
}
