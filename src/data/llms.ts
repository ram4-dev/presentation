/* /llms.txt y /llms-full.txt (https://llmstxt.org): el sitio en Markdown, para asistentes.
   Todo sale de los mismos datos que la página, así no se desactualizan. */
import { mes, periodo } from './fechas';
import libros from './libros.json';
import { novedades } from './novedades';
import { perfil, perfiles } from './persona';
import { aportes, notas, papers, proyectos, sitio, trabajos } from './sitio';

const { name, alternateName, jobTitle, worksFor, homeLocation, knowsAbout } = perfil.mainEntity;
const seccion = (titulo: string, lineas: string[]) => `## ${titulo}\n\n${lineas.join('\n')}`;
const lista = (filas: { nombre: string; que: string; url: string }[]) => filas.map(({ nombre, que, url }) => `- [${nombre}](${url}): ${que}`);

const presentacion = [
  `# ${name} (RAM4)`,
  `> ${jobTitle} at ${worksFor.name}, based in ${homeLocation.name}. Also known as ${alternateName.join(', ')}.`,
  `Topics: ${knowsAbout.join(', ')}.`,
];
const contacto = [`- Email: ${sitio.mail}`, '- [CV](https://ram4.dev/cv): PDF', ...perfiles.map((url) => `- <${url}>`)];
const charlas = notas.map(({ titulo, tipo, url }) => ({ nombre: titulo, que: tipo, url }));

export const resumen = () => [
  ...presentacion,
  seccion('Work', trabajos.map(({ empresa, cargo, desde, hasta }) => `- ${empresa}: ${cargo}, ${periodo(desde, hasta)}`)),
  seccion('Projects', lista(proyectos)),
  seccion('Open source contributions', lista(aportes)),
  seccion('Papers', lista(papers)),
  seccion('Notes and talks', lista(charlas)),
  seccion('Contact and profiles', contacto),
  seccion('Optional', [
    '- [Everything in one file](https://ram4.dev/llms-full.txt): work in detail, news, papers with authors and dates, and books',
    '- [Library](https://ram4.dev/library): books I’m reading, have read and want to read',
  ]),
].join('\n\n') + '\n';

const estante = (estado: string) => libros.filter((l) => l.estado === estado).map(({ titulo, autor }) => `- ${titulo}, by ${autor}`);

export const completo = () => [
  ...presentacion,
  sitio.bio,
  seccion('Work', trabajos.map(({ empresa, cargo, desde, hasta, que }) => `### ${empresa}\n\n${cargo}, ${periodo(desde, hasta)}\n\n${que}\n`)).trimEnd(),
  seccion('News', novedades.map(({ fecha, antes, nombre, despues, url }) => `- ${mes(fecha)}: ${antes}[${nombre}](${url})${despues}`)),
  seccion('Projects', lista(proyectos)),
  seccion('Open source contributions', lista(aportes)),
  seccion('Papers', papers.map(({ nombre, que, url, ficha }) =>
    `- [${ficha.titulo}](${url}): ${nombre}, ${mes(ficha.fecha)}. ${que} By ${[name, ...ficha.con].join(', ')}.`)),
  seccion('Notes and talks', lista(charlas)),
  seccion('Books: reading now', estante('leyendo')),
  seccion('Books: read', estante('leido')),
  seccion('Books: want to read', estante('quiero')),
  seccion('Contact and profiles', contacto),
].join('\n\n') + '\n';
