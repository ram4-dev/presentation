import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ram4.dev',
  // Las direcciones oficiales van sin barra final: /library, /bitconf.
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  integrations: [
    // Las charlas son archivos de public/, que la integración no ve. La 404 la saltea sola.
    sitemap({ customPages: ['https://ram4.dev/bitconf', 'https://ram4.dev/presentations/04-charla-codex.html'] }),
  ],
});
