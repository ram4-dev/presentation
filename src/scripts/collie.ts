import { BLUE_NOISE } from '../brand/bitmaps';
import { golpe } from './sonido';

/*
 * El collie en 3D. La forma es un casco tallado con las 40 siluetas del giro
 * original, y el color sale de esos mismos cuadros: cada píxel mira los dos
 * ángulos más cercanos y elige uno con ruido azul, así el paso se trama.
 * El esqueleto vive en el shader: cada vértice sabe si es cabeza, cola o pata.
 */
const VISTAS = 40;
const CUADRO = { w: 300, h: 254 };
const ATLAS = { w: 2400, h: 1270 };
const ELEVACION = (8 * Math.PI) / 180;
const VUELTA = Math.PI * 2;
const INICIO = (4.5 / VISTAS) * VUELTA; // la misma pose que el sprite
const TOPE = 0.34;

// Las dos rampas oficiales, de oscuro a claro, con el negro de los ojos y los rosas.
const RAMPAS = {
  claro: ['#08070f', '#100a66', '#1509a8', '#2413f0', '#4a3cfa', '#7f74ff', '#a9a4ff', '#d6d3ff', '#ffffff'],
  oscuro: ['#08070f', '#2b1fc4', '#3626e8', '#5546ff', '#7468ff', '#7f74ff', '#a9a4ff', '#d6d3ff', '#ffffff'],
};

const VERTICE = `
attribute vec3 p;
uniform float giro, inclina, salto, sienta, bosteza, pata, sacude;
uniform vec3 cabeza;
uniform vec2 cola;
varying vec3 q;
varying float desvio, boca;

vec2 rotar(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c + v.y * s, v.y * c - v.x * s); }

void main() {
  q = p * 440.0;
  vec3 v = q;
  desvio = 0.0;

  // Qué es cada vértice: pata, cola, cabeza o cuerpo.
  float delante = step(-70.0, q.z);
  float mechon = smoothstep(72.0, 98.0, q.z) * smoothstep(-222.0, -205.0, q.y);
  float pierna = smoothstep(-150.0, -215.0, q.y) * (1.0 - mechon);
  float largo = (q.y - q.z - 250.0) * 0.707 * step(q.z, -120.0);
  float collar = q.z < 125.0 ? (125.0 - q.z) * 0.82 : (q.z - 125.0) * 0.35;
  float testa = smoothstep(-16.0, 20.0, q.y - collar) * smoothstep(-90.0, -50.0, q.z);

  // Bosteza: baja la mandíbula. Lo que se estira entre los dientes es el adentro de la boca.
  boca = step(195.0, q.z) * step(q.y, 58.0 + (q.z - 195.0) * 0.22) * testa;
  vec2 bisagra = vec2(66.0, 188.0);
  v.yz = mix(v.yz, bisagra + rotar(v.yz - bisagra, -0.62 * bosteza), boca);

  // Cabeza: gira, sube y se ladea desde la nuca.
  vec2 nuca = vec2(60.0, 40.0);
  v.yz = nuca + rotar(v.yz - nuca, (cabeza.y + bosteza * 0.34) * testa);
  v.xy = vec2(0.0, 120.0) + rotar(v.xy - vec2(0.0, 120.0), cabeza.z * testa);
  v.xz = vec2(0.0, 40.0) + rotar(v.xz - vec2(0.0, 40.0), cabeza.x * testa);
  desvio += cabeza.x * testa;

  // Cola: se dobla más cuanto más lejos de la base.
  float vaiven = cola.x * sin(cola.y - largo * 0.007) * smoothstep(0.0, 190.0, largo);
  vec2 base = vec2(0.0, -225.0);
  v.xz = base + rotar(v.xz - base, vaiven * 0.7);
  v.xy = vec2(0.0, 20.0) + rotar(v.xy - vec2(0.0, 20.0), vaiven);
  desvio += vaiven * 0.7;

  // Sentarse: el cuerpo baja de atrás girando sobre los hombros, la cabeza acompaña sin inclinarse.
  float ang = 0.6 * sienta;
  vec2 hombro = vec2(-100.0, 40.0);
  float cola01 = smoothstep(0.0, 60.0, largo);
  vec2 anca = vec2(20.0, -225.0);
  vec2 cuerpo = v.yz;
  cuerpo = anca + rotar(cuerpo - anca, 0.5 * ang * cola01);
  cuerpo = hombro + rotar(cuerpo - hombro, ang);
  vec2 cuello = hombro + rotar(nuca - hombro, ang) - nuca;
  cuerpo = mix(cuerpo, v.yz + cuello, testa);
  vec2 pie = v.yz;
  if (delante < 0.5) pie = vec2(-305.0 + (v.y + 305.0) * mix(1.0, 0.62, sienta), v.z + 98.0 * sienta);
  else {
    // Dar la pata: la delantera derecha se levanta desde el hombro.
    vec2 codo = vec2(-140.0, 40.0);
    pie = codo + rotar(pie - codo, 0.95 * pata * step(q.x, 0.0));
    pie.x += 26.0 * pata * step(q.x, 0.0);
  }
  v.yz = mix(cuerpo, pie, pierna);
  v.x += sign(q.x) * 16.0 * sienta * pierna * (1.0 - delante);

  // Sacudirse: el lomo va y viene, las patas quedan.
  v.xy = vec2(0.0, -140.0) + rotar(v.xy - vec2(0.0, -140.0), sacude * (1.0 - pierna) * (1.0 + 0.5 * testa));

  v.y += salto;
  float ce = cos(inclina), se = sin(inclina);
  v.xz = rotar(v.xz, giro);
  gl_Position = vec4(v.x / 420.0, (v.y * ce - v.z * se - 35.0) / 420.0, -(v.y * se + v.z * ce) / 900.0, 1.0);
}`;

const FRAGMENTO = `
precision highp float;
uniform sampler2D atlas, ruido;
uniform vec3 rampa[9];
uniform float giro, asoma, alto, bosteza, parpado;
varying vec3 q;
varying float desvio, boca;

vec4 mirar(float k) {
  float t = -k * ${(VUELTA / VISTAS).toFixed(8)};
  float c = cos(t), s = sin(t);
  float x = q.x * c + q.z * s, z = -q.x * s + q.z * c;
  float y = q.y * ${Math.cos(ELEVACION).toFixed(6)} - z * ${Math.sin(ELEVACION).toFixed(6)};
  vec2 uv = vec2((x + 420.0) / 840.0 * ${CUADRO.w}.0, (380.0 - y) / 712.0 * ${CUADRO.h}.0);
  if (uv.x < 0.5 || uv.y < 0.5 || uv.x > ${CUADRO.w - 0.5} || uv.y > ${CUADRO.h - 0.5}) return vec4(0.0);
  vec2 casilla = vec2(mod(k, 8.0), floor(k / 8.0)) * vec2(${CUADRO.w}.0, ${CUADRO.h}.0);
  return texture2D(atlas, (casilla + uv) / vec2(${ATLAS.w}.0, ${ATLAS.h}.0));
}

void main() {
  vec2 px = floor(gl_FragCoord.xy);
  float azar = texture2D(ruido, (px + 0.5) / 64.0).r;
  float azar2 = texture2D(ruido, (px + vec2(23.5, 41.5)) / 64.0).r;
  // Aparece desde las patas, tramándose.
  if (azar >= asoma * 1.6 - (px.y / alto) * 0.6) discard;

  float f = mod(-(giro + desvio) / ${(VUELTA / VISTAS).toFixed(8)}, ${VISTAS}.0);
  float a = floor(f), b = mod(a + 1.0, ${VISTAS}.0);
  bool primero = smoothstep(0.2, 0.8, f - a) <= azar2;
  vec4 m = mirar(primero ? a : b);
  if (m.g < 0.5) m = mirar(primero ? b : a);
  if (m.g < 0.5) discard;

  float n = floor(m.r * 8.0 + 0.5 * step(0.02, m.r) * azar + 0.25);
  if (m.r > 0.05 && q.z < 290.0) n = max(n, 1.0); // el negro queda para los ojos y la nariz
  vec3 color = rampa[0];
  for (int i = 1; i < 9; i++) if (float(i) <= n) color = rampa[i];
  // Párpados: tapan el ojo desde arriba y desde abajo, y dejan una línea.
  vec3 ojo = q - vec3(sign(q.x) * 90.0, 166.0, 205.0);
  if (parpado > 0.02 && dot(ojo, ojo) < 3600.0 && (m.r < 0.45 || m.r > 0.93) && abs(ojo.y + 4.0) > 40.0 * (1.0 - parpado) + 3.0) color = rampa[6];
  if (bosteza > 0.03 && boca > 0.04 && boca < 0.96) color = boca > 0.5 && abs(q.x) < 34.0 ? vec3(0.878, 0.498, 0.682) : rampa[0];
  else if (m.b > 0.5) color = m.r > 0.75 ? vec3(1.0, 0.702, 0.820) : vec3(0.878, 0.498, 0.682);
  gl_FragColor = vec4(color, 1.0);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export async function iniciarCollie() {
  const caja = document.querySelector<HTMLElement>('.collie');
  const lienzo = caja?.querySelector('canvas');
  if (!caja || !lienzo) return;
  const fija = () => caja.classList.add('fija');

  const gl = lienzo.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return fija();

  let malla: ArrayBuffer, atlas: ImageBitmap;
  try {
    [malla, atlas] = await Promise.all([
      fetch('/collie.bin').then((r) => { if (!r.ok) throw r; return r.arrayBuffer(); }),
      fetch('/collie-360.webp').then((r) => { if (!r.ok) throw r; return r.blob(); })
        .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })),
    ]);
  } catch { return fija(); }

  const programa = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return fija();
  gl.useProgram(programa);
  const u = (n: string) => gl.getUniformLocation(programa, n);
  const donde = Object.fromEntries(['giro', 'inclina', 'asoma', 'alto', 'rampa', 'salto', 'sienta', 'bosteza', 'pata', 'sacude', 'cabeza', 'cola', 'parpado'].map((n) => [n, u(n)])) as Record<string, WebGLUniformLocation | null>;

  const [vertices, indices] = new Uint16Array(malla, 0, 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(malla, 4, vertices * 3), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 3, gl.SHORT, true, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(malla, 4 + vertices * 6, indices), gl.STATIC_DRAW);

  const textura = (unidad: number, repetir: number) => {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repetir);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repetir);
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  textura(0, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas);
  textura(1, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, Uint8Array.from(atob(BLUE_NOISE), (c) => c.charCodeAt(0)));
  gl.uniform1i(u('atlas'), 0);
  gl.uniform1i(u('ruido'), 1);
  gl.enable(gl.DEPTH_TEST);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const raiz = document.documentElement;
  let giro = -INICIO, vel = 0, inclina = 0, velInclina = 0, asoma = quieto.matches ? 1 : 0;
  let agarrado = false, encima = false, visible = false, cuadro = 0, antes = 0, reloj = 0;
  // El cuerpo, y lo que está haciendo.
  const pose = { sienta: 0, bosteza: 0, pata: 0, sacude: 0, ladea: 0, meneo: 0.2, fase: 0, yaw: 0, pitch: 0, alza: 0, rebote: 0, parpado: 0 };
  let impulso = 0, acto = 0, enActo = 0, pestaneo = 2;
  let foco: { x: number; y: number; hasta: number } | undefined;

  const pintarTema = () => gl.uniform3fv(donde.rampa!, RAMPAS[raiz.dataset.tema === 'oscuro' ? 'oscuro' : 'claro'].flatMap(rgb));
  const medir = () => {
    // Celdas de píxeles enteros, lo más cerca posible de las 300 del cuadro.
    const ancho = lienzo.clientWidth, alto = lienzo.clientHeight;
    if (!ancho || !alto) return;
    const real = ancho * devicePixelRatio;
    lienzo.width = lienzo.height = Math.round(real / Math.max(1, Math.round(real / CUADRO.w)));
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform1f(donde.alto!, lienzo.height);
  };
  const dibujar = () => {
    gl.uniform1f(donde.giro!, giro);
    gl.uniform1f(donde.inclina!, ELEVACION + inclina);
    gl.uniform1f(donde.asoma!, asoma);
    gl.uniform1f(donde.salto!, pose.alza + pose.rebote);
    gl.uniform1f(donde.sienta!, pose.sienta);
    gl.uniform1f(donde.bosteza!, pose.bosteza);
    gl.uniform1f(donde.pata!, pose.pata);
    gl.uniform1f(donde.sacude!, pose.sacude);
    gl.uniform1f(donde.parpado!, pose.parpado);
    gl.uniform3f(donde.cabeza!, pose.yaw, pose.pitch, pose.ladea);
    gl.uniform2f(donde.cola!, pose.meneo, pose.fase);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0);
    caja.classList.add('viva');
  };
  const corto = (a: number) => a - VUELTA * Math.round(a / VUELTA);
  /* La rutina: qué hace, cuántos segundos y si está sentado. No sale nunca de su lugar. */
  type Acto = [que: 'nada' | 'mira' | 'bosteza' | 'ladea' | 'pata' | 'sacude' | 'menea', dura: number, sentado: boolean];
  const RUTINA: Acto[] = [
    ['menea', 2.6, false], ['mira', 2.4, false], ['nada', 1.3, true], ['bosteza', 2.3, true], ['menea', 2.2, true], ['ladea', 1.9, true],
    ['nada', 0.8, false], ['sacude', 1, false], ['menea', 2.4, false], ['mira', 2.2, false], ['ladea', 1.7, false],
    ['nada', 1.2, true], ['mira', 2.4, true], ['pata', 2.2, true], ['menea', 2, true],
    ['nada', 0.8, false], ['bosteza', 2.3, false],
  ];
  const vivir = (dt: number) => {
    const hacia = (de: number, a: number, k: number) => de + (a - de) * (1 - Math.exp(-dt * k));
    const campana = (x: number, sube: number, baja: number) => Math.min(1, Math.max(0, Math.min(x / sube, (1 - x) / baja)));
    reloj += dt;
    enActo += dt;
    if (enActo > RUTINA[acto]![1]) { acto = (acto + 1) % RUTINA.length; enActo = 0; }
    const atento = encima || agarrado || pose.alza > 0;
    // Con música, cada tanto baila cuatro compases; el resto sigue con lo suyo.
    const beat = atento ? -1 : golpe(), baila = beat >= 0 && Math.floor(beat / 16) % 4 === 0;
    const [que, dura, sentado] = atento || baila ? ['menea', 1, false] as Acto : RUTINA[acto]!;
    const x = enActo / dura;

    // Si lo giraste, el envión se gasta y vuelve despacio a su pose.
    if (!agarrado) {
      vel = hacia(vel, 0, 1.9);
      giro += vel * dt;
      if (Math.abs(vel) < 1.2) giro += corto(-INICIO - giro) * (1 - Math.exp(-dt * 2.4));
      velInclina += (-inclina * 90 - velInclina * 13) * dt;
      inclina += velInclina * dt;
    }

    pose.sienta = hacia(pose.sienta, sentado ? 1 : 0, 7);
    pose.bosteza = hacia(pose.bosteza, que === 'bosteza' ? campana(x, 0.3, 0.25) : 0, 9);
    pose.ladea = hacia(pose.ladea, baila ? (Math.floor(beat) % 2 ? 0.2 : -0.2) : que === 'ladea' ? (acto % 2 ? 0.3 : -0.3) : 0, baila ? 13 : 8);
    pose.rebote = baila ? Math.sin((beat % 1) * Math.PI) * 11 : hacia(pose.rebote, 0, 12);
    pose.pata = hacia(pose.pata, que === 'pata' ? campana(x, 0.18, 0.2) * (0.86 + 0.14 * Math.sin(reloj * 9)) : 0, 10);
    pose.sacude = que === 'sacude' ? Math.sin(enActo * 34) * 0.17 * campana(x, 0.15, 0.6) : hacia(pose.sacude, 0, 14);

    // Cola: siempre algo, mucho si estás encima.
    const ganas = atento ? 1 : que === 'menea' ? 0.75 : que === 'nada' || que === 'mira' ? 0.3 : 0.12;
    pose.meneo = hacia(pose.meneo, 0.42 * ganas, 5);
    pose.fase += dt * (6 + 13 * ganas);

    // Ojos: pestañea cada tanto; al bostezar los cierra.
    pestaneo -= dt;
    if (pestaneo < -0.13) pestaneo = 1.6 + Math.random() * 3.2;
    pose.parpado = hacia(pose.parpado, pose.bosteza > 0.35 || pestaneo < 0 ? 1 : 0, 34);

    // Cabeza: sigue al mouse si lo tiene a la vista; si no, mira al frente o curiosea.
    let my = que === 'mira' ? Math.sin(x * Math.PI * 2) * 0.62 : Math.sin(reloj * 0.9) * 0.06;
    let mp = Math.sin(reloj * 1.7) * 0.025;
    const c = lienzo.getBoundingClientRect();
    const mirando = foco && performance.now() < foco.hasta && que !== 'bosteza';
    if (mirando || que === 'menea' || que === 'pata' || que === 'ladea') {
      const dx = mirando ? foco!.x - (c.left + c.width / 2) : 0, dy = mirando ? foco!.y - (c.top + c.height * 0.36) : 0;
      const relativo = corto(Math.atan2(dx, 260) - giro);
      if (Math.abs(relativo) < 1.9) {
        my = Math.max(-0.72, Math.min(0.72, relativo));
        if (mirando) mp = Math.max(-0.3, Math.min(0.26, -Math.atan2(dy, 420)));
      }
    }
    pose.yaw = hacia(pose.yaw, my, 6);
    if (baila) mp -= 0.2 * Math.exp(-(beat % 1) * 4);
    pose.pitch = hacia(pose.pitch, mp, baila ? 20 : 6);

    // Salto: impulso y gravedad.
    if (impulso || pose.alza > 0) {
      impulso -= 1500 * dt;
      pose.alza += impulso * dt;
      if (pose.alza <= 0) { pose.alza = 0; impulso = 0; }
    }
  };
  const paso = (ms: number) => {
    const dt = Math.min(0.05, antes ? (ms - antes) / 1000 : 0.016);
    antes = ms;
    asoma = Math.min(1, asoma + dt / 0.7);
    if (!quieto.matches) vivir(dt);
    else if (!agarrado) inclina *= Math.exp(-dt * 8);
    dibujar();
    const enReposo = quieto.matches && !agarrado && asoma === 1 && Math.abs(inclina) < 0.002;
    cuadro = visible && !document.hidden && !enReposo ? requestAnimationFrame(paso) : 0;
  };
  const andar = () => {
    if (cuadro || !visible || document.hidden) return;
    antes = 0;
    cuadro = requestAnimationFrame(paso);
  };

  const saltar = () => { if (!pose.alza && !quieto.matches) impulso = 430; };
  addEventListener('pointermove', (e) => { foco = { x: e.clientX, y: e.clientY, hasta: performance.now() + 4000 }; }, { passive: true });
  caja.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') encima = true; });
  caja.addEventListener('pointerleave', () => { encima = false; acto = enActo = 0; });

  let px = 0, py = 0, pt = 0, recorrido = 0;
  caja.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    agarrado = true;
    [px, py, pt] = [e.clientX, e.clientY, e.timeStamp];
    vel = recorrido = 0;
    caja.setPointerCapture(e.pointerId);
    caja.classList.add('agarrado');
    andar();
  });
  caja.addEventListener('pointermove', (e) => {
    if (!agarrado) return;
    const dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(1, e.timeStamp - pt) / 1000;
    [px, py, pt] = [e.clientX, e.clientY, e.timeStamp];
    recorrido += Math.abs(dx) + Math.abs(dy);
    const paso = (dx / caja.clientWidth) * 3.4;
    giro += paso;
    vel = Math.max(-14, Math.min(14, vel * 0.6 + (paso / dt) * 0.4));
    inclina = Math.max(-TOPE, Math.min(TOPE, inclina + (dy / caja.clientHeight) * 1.1));
    velInclina = 0;
  });
  const soltar = (e: PointerEvent) => {
    if (!agarrado) return;
    agarrado = false;
    if (e.timeStamp - pt > 90) vel = 0; // lo frenó antes de soltar
    caja.classList.remove('agarrado');
    if (recorrido < 6 && e.type === 'pointerup') saltar(); // fue un toque, no un arrastre
    andar();
  };
  caja.addEventListener('pointerup', soltar);
  caja.addEventListener('pointercancel', soltar);
  caja.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return saltar(); }
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    if (quieto.matches) giro += dir * 0.3;
    else vel = dir * 7;
    if (quieto.matches) dibujar();
    andar();
  });

  pintarTema();
  medir();
  new ResizeObserver(() => { medir(); dibujar(); }).observe(lienzo);
  new MutationObserver(() => { pintarTema(); dibujar(); }).observe(raiz, { attributeFilter: ['data-tema'] });
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; andar(); }).observe(lienzo);
  document.addEventListener('visibilitychange', andar);
  quieto.addEventListener('change', andar);
  lienzo.addEventListener('webglcontextlost', () => { visible = false; caja.classList.remove('viva'); fija(); });
}
