export const sitio = {
  nombre: 'Ramiro Carnicer Souble',
  titulo: 'Ramiro Carnicer Souble (RAM4), Backend Software Engineer',
  /* Para buscadores y para la tarjeta que se ve al compartir el link. */
  descripcion: 'Ramiro Carnicer Souble (RAM4), backend software engineer in Buenos Aires. I work on search at Mercado Libre and build AI agents and open source tools.',
  rol: 'Software engineer on the search engine at Mercado Libre',
  bio: 'I build products in my free time. Ideas are worth nothing, executing them is everything.',
  mail: 'contacto@ram4.dev',
};

export const redes = [
  { nombre: 'X', icono: 'x', url: 'https://x.com/ram4_dev' },
  { nombre: 'GitHub', icono: 'github', url: 'https://github.com/ram4-dev' },
  { nombre: 'LinkedIn', icono: 'linkedin', url: 'https://ar.linkedin.com/in/ramirocarnicersouble' },
  { nombre: 'Instagram', icono: 'instagram', url: 'https://www.instagram.com/ram4.dev/' },
  { nombre: 'CV', icono: 'cv', url: 'https://ram4.dev/cv' },
] as const;

/* Sin `hasta`, es el trabajo actual. */
export const trabajos: { empresa: string; cargo: string; desde: string; hasta?: string; que: string }[] = [
  {
    empresa: 'Mercado Libre', cargo: 'Backend Software Engineer', desde: '2025-12',
    que: 'I work on Search as a Service, the platform behind search, which handles millions of requests a day. I’m responsible for three verticals: B2C, B2B and Affiliates. I led the migration of a full initiative from a monolith to microservices in one quarter, and I build agentic search and automations with AI agents.',
  },
  {
    empresa: 'AYI Group, for Grupo Arcor', cargo: 'Full Stack Engineer', desde: '2025-03', hasta: '2025-12',
    que: 'Reactive microservices for a mass messaging platform that launched campaigns of up to 300,000 emails. Java, Spring WebFlux, RabbitMQ and Kubernetes.',
  },
  {
    empresa: 'Wymaq', cargo: 'Full Stack Developer', desde: '2024-09', hasta: '2025-02',
    que: 'I owned the reporting features for one client end to end, working directly with the owner and the product team. Laravel and AngularJS.',
  },
];

export const proyectos = [
  { nombre: 'rstack', que: 'How I work with Claude Code, packed as a plugin.', url: 'https://github.com/ram4-dev/rstack' },
  { nombre: 'Plot', que: 'Twitch predictions with their own pool.', url: 'https://plot.cash' },
  { nombre: 'Nana Wallet', que: 'A wallet you text the way you talk.', url: 'https://nanalanding.vercel.app' },
  { nombre: 'Agent Notifications', que: 'One inbox where my agents ask me things.', url: 'https://x.com/ram4_dev/status/2132232731765391405' },
  { nombre: 'aiwq', que: 'Metrics for your Claude Code sessions, no install.', url: 'https://github.com/ram4-dev/aiwq' },
  { nombre: 'Hackvault', que: 'Shared secrets with no server in the middle.', url: 'https://github.com/ram4-dev/pears-vault' },
  { nombre: 'ESP32 Voice Agent', que: 'Press a button, talk, and it answers.', url: 'https://github.com/ram4-dev/esp32-hermes-voice' },
];

/* Forks, plugins y PRs para proyectos de otras personas. */
export const aportes = [
  { nombre: 'ArgenHex', que: 'My fork of Hex, tuned for rioplatense Spanish.', url: 'https://x.com/ram4_dev/status/2133312678609514736' },
  { nombre: 'Herdr', que: 'Plugins for automations, notifications and usage.', url: 'https://github.com/ram4-dev?tab=repositories&q=herdr' },
  { nombre: 'Pi Roam', que: 'Plugins for crews of agents, plus a mobile app.', url: 'https://github.com/ram4-dev/rstack-pi-roam-plugins' },
  { nombre: 'Vorssaint', que: 'Open PR: answer coding agents from the Mac notch.', url: 'https://github.com/vorssaint/vorssaint-utils/pull/4660' },
];

/* `ficha` no se ve en la página: son los datos completos, para buscadores y para llms-full.txt. */
export const papers = [
  {
    nombre: 'S-OWMI', que: 'An audit framework for open-weight LLMs in LatAm.', url: 'https://ram4.dev/paper-sowmi.pdf',
    ficha: {
      tipo: 'ScholarlyArticle', titulo: 'S-OWMI: A Perimeter Auditing Framework for Open-Weight Models in Latin American Institutions', fecha: '2026-06',
      con: ['Mauricio Genta', 'Federico Hörl', 'Nicolás Adrian Oroz'],
    },
  },
  {
    nombre: 'Memory Poisoning', que: 'How poisoned memories shift what agents do.', url: 'https://ram4dev.substack.com/p/poisoned-memories-can-shift-agent',
    ficha: { tipo: 'Article', titulo: 'Poisoned memories can shift agent behavior, depending on the current prompt', fecha: '2026-09-30', con: [] as string[] },
  },
];

export const notas = [
  { titulo: 'Plot for Island DAO', tipo: 'Pitch', url: 'https://plot.cash/pitch' },
  { titulo: 'Read the code! at LABITCONF 2026', tipo: 'Talk', url: 'https://ram4.dev/bitconf' },
  { titulo: 'Complexity ≠ Intelligence', tipo: 'Article', url: 'https://x.com/i/article/2049084602896064512' },
  { titulo: 'SDD and multi-agent architecture', tipo: 'Talk', url: 'https://ram4.dev/presentations/04-charla-codex.html' },
  { titulo: 'Orca mini tutorial', tipo: 'Video', url: 'https://x.com/ram4_dev/status/2082628447537373354' },
  { titulo: 'Dashboards are dying', tipo: 'LinkedIn', url: 'https://es.linkedin.com/posts/ramirocarnicersouble_los-dashboards-de-datos-van-a-morir-cuando-activity-7442544569130541056-E18R' },
  { titulo: 'Why People teams fail at data', tipo: 'LinkedIn', url: 'https://es.linkedin.com/posts/ramirocarnicersouble_la-gente-de-rrhh-no-sirve-para-nada-eso-activity-7438310576201576448-6JqC' },
];
