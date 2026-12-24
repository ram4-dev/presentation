import { calcular } from './calendario';

const PRIMERA = 3400; // la pasada en la que va pintando el año
const VUELTA = 42000; // después camina sin apuro

export const horaBA = () =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());

export function iniciarPaseo() {
  const seccion = document.querySelector<HTMLElement>('.paseo');
  const paseante = seccion?.querySelector<HTMLElement>('.paseante');
  const mini = seccion?.querySelector<HTMLElement>('.mini');
  const dias = seccion?.querySelector<SVGGElement>('.dias');
  if (!seccion || !paseante || !mini || !dias) return;

  leerDias(seccion);
  if (import.meta.env.PROD) actualizar(seccion);

  // De una a siete de la mañana, en Buenos Aires, el collie duerme.
  const hora = Number(horaBA().slice(0, 2));
  const duerme = hora >= 1 && hora < 7;
  if (duerme) seccion.classList.add('duerme');

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let camina: Animation | undefined;

  if (!quieto) {
    seccion.classList.add('espera');
    new IntersectionObserver((entradas, obs) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      obs.disconnect();
      seccion.classList.remove('espera');
      dias.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, { duration: PRIMERA, easing: 'steps(53)' });
      if (duerme) return;
      const cruzar = [{ transform: 'translateX(-50px)' }, { transform: 'translateX(100%)' }];
      seccion.classList.add('corre');
      camina = paseante.animate(cruzar, { duration: PRIMERA, easing: 'linear' });
      camina.finished.then(() => {
        seccion.classList.remove('corre');
        camina = paseante.animate(cruzar, { duration: VUELTA, iterations: Infinity });
      }, () => {});
    }, { threshold: 0.6 }).observe(seccion);
  }

  // Si lo saludás, frena y se pone contento.
  let reloj = 0;
  const saludar = () => {
    if (duerme) return;
    clearTimeout(reloj);
    camina?.pause();
    seccion.classList.add('contento');
    reloj = window.setTimeout(() => { seccion.classList.remove('contento'); camina?.play(); }, 1600);
  };
  mini.addEventListener('pointerenter', saludar);
  mini.addEventListener('focus', saludar);
  mini.addEventListener('click', saludar);
}

/* Como en GitHub: al pasar por un día, dice cuánto hubo. */
function leerDias(seccion: HTMLElement) {
  const anio = seccion.querySelector<SVGSVGElement>('.anio')!;
  const dia = seccion.querySelector<SVGRectElement>('.dia')!;
  const cuenta = seccion.querySelector<HTMLElement>('[data-cuenta]')!;
  const original = [...cuenta.childNodes];
  let actual = -1;

  const mostrar = (e: PointerEvent) => {
    const conteos = anio.dataset.conteos!.split(',').map(Number), desde = Date.parse(anio.dataset.desde!);
    const c = anio.getBoundingClientRect();
    const semana = Math.floor(((e.clientX - c.left) / c.width) * Math.ceil(conteos.length / 7));
    const fila = Math.max(0, Math.min(6, Math.floor(((e.clientY - c.top) / c.height) * 7)));
    const i = semana * 7 + fila;
    if (i === actual || !(i in conteos)) return;
    actual = i;
    dia.setAttribute('x', String(semana));
    dia.setAttribute('y', String(fila));
    dia.classList.add('activo');
    const n = conteos[i]!;
    const fecha = new Date(desde + i * 86400000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
    cuenta.textContent = `${n || 'No'} contribution${n === 1 ? '' : 's'} on ${fecha}`;
  };
  anio.addEventListener('pointermove', mostrar);
  anio.addEventListener('pointerdown', mostrar);
  anio.addEventListener('pointerleave', () => {
    actual = -1;
    dia.classList.remove('activo');
    cuenta.replaceChildren(...original);
  });
}

/* Los datos en vivo, del mismo servidor. Si no llegan, queda la foto. */
const TONOS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
type Dia = { date: string; count: number; color: string };

async function actualizar(seccion: HTMLElement) {
  try {
    const r = await fetch('/api/github-activity', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return;
    const perfil = (await r.json()).profile;
    const dias: Dia[] = (perfil?.calendar ?? []).flatMap((s: { days: Dia[] }) => s.days);
    if (dias.length < 360) return;
    const conteos = dias.map((d) => d.count), desde = dias[0]!.date;
    const { semanas, figuras, meses, resumen } = calcular(desde, conteos, dias.map((d) => Math.max(0, TONOS.indexOf(d.color))).join(''));
    const anio = seccion.querySelector<SVGSVGElement>('.anio')!;
    anio.setAttribute('viewBox', `0 0 ${semanas} 7`);
    anio.setAttribute('aria-label', resumen);
    anio.dataset.desde = desde;
    anio.dataset.conteos = conteos.join();
    anio.querySelector('.base')!.setAttribute('d', figuras.join(''));
    anio.querySelectorAll('.dias path').forEach((p, i) => p.setAttribute('d', figuras[i + 1]!));
    seccion.querySelector('.meses')!.replaceChildren(...meses.map(({ x, texto }) => {
      const mes = document.createElement('span');
      mes.style.left = x;
      mes.textContent = texto;
      return mes;
    }));
    const total: number = perfil.activity?.total_contributions || conteos.reduce((a, b) => a + b, 0);
    seccion.querySelector('.leyenda .enlace')!.textContent = `${total.toLocaleString('en-US')} contributions`;
  } catch { /* sin red o sin servidor: queda la foto */ }
}
