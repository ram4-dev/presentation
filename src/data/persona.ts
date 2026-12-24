/* Quién soy, para buscadores y asistentes (JSON-LD, https://schema.org). */
import { papers } from './sitio';

const SITIO = 'https://ram4.dev/';
const YO = `${SITIO}#person`;

/* Perfiles que son míos. El ORCID va acá cuando exista: 'https://orcid.org/0000-0000-0000-0000'. */
export const perfiles = [
  'https://github.com/ram4-dev',
  'https://x.com/ram4_dev',
  'https://ar.linkedin.com/in/ramirocarnicersouble',
  'https://www.instagram.com/ram4.dev/',
  'https://ram4dev.substack.com',
];

export const perfil = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: SITIO,
  mainEntity: {
    '@type': 'Person',
    '@id': YO,
    name: 'Ramiro Carnicer Souble',
    alternateName: ['Rama', 'RAM4', 'ram4_dev'],
    url: SITIO,
    jobTitle: 'Backend Software Engineer',
    worksFor: { '@type': 'Organization', name: 'Mercado Libre' },
    homeLocation: { '@type': 'Place', name: 'Buenos Aires, Argentina' },
    knowsAbout: ['Search', 'AI agents', 'Multi-agent systems', 'AI safety'],
    sameAs: perfiles,
  },
};

/* El sitio y los papers, atados a la misma persona por su @id. */
export const obras = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITIO}#website`, url: SITIO, name: 'RAM4', alternateName: 'ram4.dev', inLanguage: 'en', publisher: { '@id': YO } },
    ...papers.map(({ url, ficha }) => ({
      '@type': ficha.tipo,
      headline: ficha.titulo,
      url,
      datePublished: ficha.fecha,
      inLanguage: 'en',
      author: [{ '@id': YO }, ...ficha.con.map((name) => ({ '@type': 'Person', name }))],
    })),
  ],
};
