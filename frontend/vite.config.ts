import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'

function localApi(server: ViteDevServer | PreviewServer) {
  server.middlewares.use(async (req, res, next) => {
    if (req.url?.split('?')[0] !== '/api/games') return next()
    const modulePath = './api/games.mjs'
    const { default: handler } = await import(modulePath)
    await handler(req, res)
  })
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'public-games',
      configureServer: localApi,
      configurePreviewServer: localApi,
    },
  ],
  server: { port: 5174 },
})
