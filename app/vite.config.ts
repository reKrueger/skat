// Vite = das Werkzeug, das während der Entwicklung die App im Browser anzeigt
// und beim "build" alles zu fertigen Website-Dateien zusammenpackt.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // PWA: macht die Website installierbar ("Zum Home-Bildschirm") und offline nutzbar.
    VitePWA({
      // Neue Versionen werden automatisch geladen, sobald Internet da ist
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      manifest: {
        name: 'Skat',
        short_name: 'Skat',
        description: 'Skatliste für die Runde: Spiele eintragen, Werte automatisch rechnen, Statistik',
        lang: 'de',
        theme_color: '#1877f2',
        background_color: '#f2f4f8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Relativer Pfad, damit die fertige Website im Unterordner läuft
  // (https://rekrueger.github.io/skat/).
  base: './',
})
