/*
 * El reproductor oficial de Spotify (iFrame API). Se carga recién cuando alguien aprieta play:
 * hasta ahí el sitio no le pide nada a Spotify.
 */
export interface EstadoSpotify { isPaused: boolean; isBuffering: boolean; duration: number; position: number }
export interface ControlSpotify {
  resume(): void; pause(): void; seek(segundos: number): void;
  addListener(que: 'ready' | 'playback_update', fn: (ev: { data: EstadoSpotify }) => void): void;
}
interface Api { createController(donde: HTMLElement, opciones: { uri: string; width: string; height: number }, listo: (c: ControlSpotify) => void): void }
declare global { interface Window { onSpotifyIframeApiReady?: (api: Api) => void } }

/** Pone la tarjeta adentro de `caja`. Falla si Spotify no contesta: sin red, o con un bloqueador. */
export function abrirSpotify(caja: HTMLElement, id: string, alMover: (e: EstadoSpotify) => void) {
  return new Promise<ControlSpotify>((listo, mal) => {
    const lugar = document.createElement('div'), script = document.createElement('script');
    const fallar = () => { caja.replaceChildren(); script.remove(); mal(new Error('Spotify no cargó')); };
    const reloj = window.setTimeout(fallar, 12000);
    window.onSpotifyIframeApiReady = (api) => api.createController(lugar, { uri: `spotify:track:${id}`, width: '100%', height: 80 }, (c) => {
      c.addListener('playback_update', (ev) => alMover(ev.data));
      c.addListener('ready', () => { clearTimeout(reloj); listo(c); });
    });
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    script.onerror = () => { clearTimeout(reloj); fallar(); };
    caja.replaceChildren(lugar);
    document.head.append(script);
  });
}
