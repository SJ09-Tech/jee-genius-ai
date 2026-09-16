import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'JEE Genius AI by SJ Tech',
        short_name: 'JEE Genius AI',
        description: 'Your AI Guru for JEE Rank 1',
        theme_color: '#0A0A0F',
        background_color: '#0A0A0F',
        display: 'standalone',
        icons: [
          {
            src: 'https://via.placeholder.com/192x192.png?text=SJ+Tech',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'https://via.placeholder.com/512x512.png?text=SJ+Tech',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})
