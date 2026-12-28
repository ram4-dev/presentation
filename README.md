# ram4.dev

Personal landing of Ramiro Carnicer Souble. A static [Astro](https://astro.build) site, hand-written CSS, WebGL for the banner, the background and the 3D collie, plus three small Node handlers.

```bash
npm install
npm run dev      # http://localhost:4321, the page only
npm run build    # type-checks and writes dist/
npm start        # http://localhost:3000, dist/ plus the API, like production
npm test         # routes, private files and byte ranges (needs a build)
```

## Where things live

| Path | What it is |
|---|---|
| `DESIGN.md` | How the page looks, moves and sounds, and why. Read it before changing any of that |
| `src/data/sitio.ts` | Copy, work, projects, papers, notes, social links and email |
| `src/data/novedades.ts` | The news. Add one line, with the link's text in `[brackets]`; they sort by date and the page shows the first six |
| `src/data/persona.ts` | Who Ramiro is, for search engines (JSON-LD). New profiles, like an ORCID, go in `perfiles` |
| `src/data/llms.ts` | Writes `/llms.txt` and `/llms-full.txt` from the files above |
| `src/data/libros.json` | Books of the library, on the home page and in `/library`. `node herramientas/libros.mjs` downloads the Goodreads export through the Aside browser and updates them; with a path, it reads an [export downloaded by hand](https://www.goodreads.com/review/import). Only what the page shows goes in: no reviews or private notes |
| `src/data/musica.ts`, `public/musica/` | Tracks of the player. `herramientas/musica.py` (numpy, scipy) composes them |
| `src/data/github.json` | Snapshot of the contribution calendar, used until the live data arrives |
| `src/styles/global.css` | Colors and type at the top, then the whole page |
| `src/scripts/banner.ts`, `polvo.ts` | Logo animation, traced from the original video, and its loose grain |
| `src/scripts/fondo.ts` | Background grain that follows the mouse |
| `src/scripts/collie.ts` | The 3D collie. What it does, and in which order, is in `RUTINA` |
| `src/scripts/libros.ts`, `estantes.ts`, `biblioteca.ts` | Goodreads export to books, books to shelves, and how the shelves behave |
| `src/scripts/sonido.ts`, `musica.ts` | Shared audio engine and floating player |
| `public/presentations/`, `public/paper-sowmi.pdf` | Talks and paper. `/bitconf` is the short address of the LABITCONF deck, set in `scripts/server.js` and `vercel.json` |
| `cv/` | The PDF behind `/cv` |

Code and comments are in Spanish, the page is in English.

## API

| Route | What it does |
|---|---|
| `/cv` | The CV, as a PDF that opens in the browser |
| `/api/github-activity` | Contribution calendar and repositories, cached for an hour. Without `GITHUB_TOKEN` there is no calendar and the page keeps its snapshot |
| `/api/libros` | `src/data/libros.json` as it is on `main`, cached for an hour, so new books show up without a deploy |
| `/api/chat` | Assistant that answers from `content/*.md` through any OpenAI-compatible provider. The page no longer links to it |

Environment variables are documented in `.env.example`.

## Deploy

- **Vercel**: serves ram4.dev. `vercel.json` builds the site and runs `api/` as functions. Every push to `main` goes to production, and pull requests get a preview. `www.ram4.dev` redirects to `ram4.dev`.
- **Docker**: the `Dockerfile` builds the same site and runs `scripts/server.js` on port 3000, with `/healthz` for health checks. An alternative to host it yourself; it is not what serves ram4.dev.
