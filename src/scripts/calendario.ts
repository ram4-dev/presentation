/* El año de GitHub, de números a figuras. Lo usan el build, con la foto fija, y la página, con los datos en vivo. */
const DIA = 86400000;

export function calcular(desde: string, conteos: number[], niveles: string) {
  const semanas = Math.ceil(conteos.length / 7), inicio = Date.parse(desde);
  const fecha = (i: number, forma: Intl.DateTimeFormatOptions) => new Date(inicio + i * DIA).toLocaleDateString('en-US', { ...forma, timeZone: 'UTC' });
  // Un solo path por nivel: un año pesa como cinco figuras.
  const figuras = [0, 1, 2, 3, 4].map((n) =>
    [...niveles].map((d, i) => (Number(d) === n ? `M${Math.floor(i / 7)} ${i % 7}h.86v.86h-.86z` : '')).join(''));
  // Como en GitHub: el mes se escribe en la primera semana que lo empieza, si hay lugar.
  const mes = (s: number) => new Date(inicio + s * 7 * DIA).getUTCMonth();
  const cortes = Array.from({ length: semanas }, (_, s) => s).filter((s) => !s || mes(s) !== mes(s - 1));
  const meses = cortes.filter((s, i) => (cortes[i + 1] ?? semanas) - s > 2)
    .map((s) => ({ x: `${((s / semanas) * 100).toFixed(3)}%`, texto: fecha(s * 7, { month: 'short' }) }));
  const pico = conteos.indexOf(Math.max(...conteos));
  const largo = { month: 'long', year: 'numeric' } as const;
  return {
    semanas, figuras, meses,
    resumen: `Daily GitHub activity from ${fecha(0, largo)} to ${fecha(conteos.length - 1, largo)}, with a peak of ${conteos[pico]} contributions on ${fecha(pico, { month: 'long', day: 'numeric' })}.`,
  };
}
