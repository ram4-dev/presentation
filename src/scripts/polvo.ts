/*
 * El grano de las letras, suelto. Cada celda de la palabra "Ram" es una partícula con su lugar:
 * el mouse la empuja, una brisa la remueve y un resorte corto la trae de vuelta, así que el
 * polvo es denso pero nunca se aleja de la letra. En reposo caen justo donde iban.
 */
const VERTICE = `
attribute vec4 d;
uniform vec2 tam;
varying float fila, brillo;
void main() {
  vec2 c = floor(d.xy) + 0.5;
  gl_Position = vec4(c.x / tam.x * 2.0 - 1.0, 1.0 - c.y / tam.y * 2.0, 0.0, 1.0);
  gl_PointSize = 1.0;
  fila = d.z;
  brillo = d.w;
}`;
const FRAGMENTO = `
precision highp float;
uniform sampler2D ruido;
uniform vec2 tam;
uniform vec3 puntero;
uniform float grano, vivo, titila;
varying float fila, brillo;
void main() {
  vec2 px = vec2(floor(gl_FragCoord.x) + 0.5, tam.y - floor(gl_FragCoord.y) - 0.5);
  float r = texture2D(ruido, px / 64.0).r * 0.996;
  vec2 e = (px - puntero.xy) * grano;
  float luz = exp(-dot(e, e) / 420.0) * puntero.z;
  // Vivo: el tramado se abre: más puntos de cada tono, y titilan.
  float g = mix(r, fract(r + titila * 0.13) * 2.3 - 0.4, vivo);
  float tono = clamp(floor(fila * 0.0455 + luz * 2.6 + brillo + g), 0.0, 3.0);
  gl_FragColor = vec4(tono < 1.0 ? vec3(0.416, 0.373, 0.976) : tono < 2.0 ? vec3(0.498, 0.463, 0.984) : tono < 3.0 ? vec3(0.580, 0.553, 0.992) : vec3(0.663, 0.643, 1.0), 1.0);
}`;

const CADA_BRISA = 2.6;

type Marco = { cols: number; filas: number; x: number; y: number; grano: number; vivo: number; titila: number; puntero: { x: number; y: number; fuerza: number } };

export function crearPolvo(gl: WebGLRenderingContext, palabra: Uint8Array, ancho: number) {
  const programa = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  // El 0 ya lo usa el banner para su triángulo.
  gl.bindAttribLocation(programa, 1, 'd');
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return undefined;
  const u = Object.fromEntries(['tam', 'puntero', 'grano', 'ruido', 'vivo', 'titila'].map((n) => [n, gl.getUniformLocation(programa, n)])) as Record<string, WebGLUniformLocation | null>;

  const celdas: number[] = [];
  palabra.forEach((v, i) => { if (v) celdas.push(i); });
  const L = celdas.length;
  const azar = () => Float32Array.from({ length: L }, Math.random);
  const casaX = Float32Array.from(celdas, (i) => i % ancho), casaY = Float32Array.from(celdas, (i) => Math.floor(i / ancho));
  const dx = new Float32Array(L), dy = new Float32Array(L), vx = new Float32Array(L), vy = new Float32Array(L);
  const a = azar(), b = azar(), llevada = new Uint8Array(L);
  const resorte = Float32Array.from({ length: L }, (_, i) => 30 + 50 * b[i]!);

  const datos = new Float32Array(L * 4);
  const bufer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufer);
  gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW);

  let soplo = 0.6, ladoSoplo = 1, agitado = false;

  /** Todo a su lugar, para que la animación del logo termine y siga sin un salto. */
  const juntar = () => { for (const v of [dx, dy, vx, vy]) v.fill(0); soplo = 0.6; };

  function mover(dt: number, m: Marco) {
    const { puntero: p } = m, R = 46 / (m.grano * 4), R2 = R * R;
    // La brisa cruza la palabra en diagonal, ida y vuelta, y remueve tres granos de cada cuatro.
    soplo -= dt;
    if (soplo < -2.2) { soplo = CADA_BRISA - 2.2; ladoSoplo = -ladoSoplo; llevada.fill(0); }
    const frente = soplo < 0 ? -40 + -soplo * 170 : -1e4;
    const px = p.x - m.x, py = p.y - m.y, empuja = p.fuerza > 0.02;
    const freno = Math.exp(-dt * 4.4);
    agitado = false;
    for (let i = 0; i < L; i++) {
      const X = casaX[i]! + dx[i]!, Y = casaY[i]! + dy[i]!;
      if (empuja) {
        const ex = X - px, ey = Y - py, d2 = ex * ex + ey * ey;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * p.fuerza * (420 + 1900 * a[i]!) * dt;
          vx[i]! += (ex / d) * f - (ey / d) * f * 0.7;
          vy[i]! += (ey / d) * f + (ex / d) * f * 0.7;
        }
      }
      if (!llevada[i]) {
        const x = ladoSoplo > 0 ? casaX[i]! : ancho - casaX[i]!;
        if (x + casaY[i]! * 0.4 < frente) {
          llevada[i] = 1;
          if (b[i]! < 0.75) { vx[i]! += ladoSoplo * (14 + 58 * a[i]! * a[i]!); vy[i]! += (Math.random() - 0.62) * 62 * a[i]!; }
        }
      }
      if (!dx[i] && !dy[i] && !vx[i] && !vy[i]) continue;
      vx[i] = (vx[i]! - dx[i]! * resorte[i]! * dt) * freno;
      vy[i] = (vy[i]! - dy[i]! * resorte[i]! * dt) * freno;
      dx[i]! += vx[i]! * dt;
      dy[i]! += vy[i]! * dt;
      if (Math.abs(dx[i]!) + Math.abs(dy[i]!) < 0.5 && Math.abs(vx[i]!) + Math.abs(vy[i]!) < 1.5) dx[i] = dy[i] = vx[i] = vy[i] = 0;
      else agitado = true;
    }
  }

  function dibujar(m: Marco) {
    let k = 0;
    for (let i = 0; i < L; i++) {
      datos[k++] = m.x + casaX[i]! + dx[i]! + 0.5; datos[k++] = m.y + casaY[i]! + dy[i]! + 0.5; datos[k++] = casaY[i]! + 0.5;
      datos[k++] = dx[i] || dy[i] ? Math.min(2.4, (Math.abs(dx[i]!) + Math.abs(dy[i]!)) * 0.12) : 0; // en vuelo se aclaran
    }
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos.subarray(0, k));
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(u.tam!, m.cols, m.filas);
    gl.uniform3f(u.puntero!, m.puntero.x, m.puntero.y, m.puntero.fuerza);
    gl.uniform1f(u.grano!, m.grano);
    gl.uniform1f(u.vivo!, m.vivo);
    gl.uniform1f(u.titila!, m.titila);
    gl.uniform1i(u.ruido!, 0);
    gl.drawArrays(gl.POINTS, 0, k / 4);
    gl.disableVertexAttribArray(1);
  }

  return { juntar, mover, dibujar, agitado: () => agitado };
}
