/* Novedades del home. Para sumar una alcanza con agregar una línea acá, en cualquier lugar:
   se ordenan solas por fecha y, dentro del mismo mes, quedan en el orden de esta lista.
   fecha: ISO, 'AAAA-MM' o 'AAAA-MM-DD'. texto: lo que va entre [corchetes] lleva el link. */
export const novedades = [
  { fecha: '2026-12', texto: '[Pi Roam plugins] are out: crews of agents, PRs and automations.', url: 'https://github.com/ram4-dev/rstack-pi-roam-plugins' },
  { fecha: '2026-12', texto: 'Released [ArgenHex], with a dictation cleanup model I trained for rioplatense Spanish.', url: 'https://x.com/ram4_dev/status/2133312678609514736' },
  { fecha: '2026-12', texto: '[Agent Notifications] is live: one inbox where my agents ask me things.', url: 'https://x.com/ram4_dev/status/2132232731765391405' },
  { fecha: '2026-10', texto: 'Gave [Read the code!] at LABITCONF 2026.', url: 'https://ram4.dev/bitconf' },
  { fecha: '2026-10', texto: 'Pitched [Plot] at IslandDAO V5 in Florianópolis.', url: 'https://plot.cash/pitch' },
  { fecha: '2026-09', texto: 'Published [Poisoned memories can shift agent behavior].', url: 'https://ram4dev.substack.com/p/poisoned-memories-can-shift-agent' },
  { fecha: '2026-08', texto: 'Co-built [Nana Wallet] at Aleph Hackathon.', url: 'https://nanalanding.vercel.app' },
  { fecha: '2026-06', texto: 'Co-authored [S-OWMI], an audit framework for open-weight LLMs in Latin America.', url: 'https://ram4.dev/paper-sowmi.pdf' },
]
  .map(({ fecha, texto, url }) => {
    const partes = /^(.*)\[(.+)\](.*)$/.exec(texto);
    if (!partes) throw new Error(`A la novedad "${texto}" le faltan los [corchetes] del link.`);
    return { fecha, antes: partes[1]!, nombre: partes[2]!, despues: partes[3]!, url };
  })
  .sort((a, b) => b.fecha.slice(0, 7).localeCompare(a.fecha.slice(0, 7)));
