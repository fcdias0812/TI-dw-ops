import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// `npm run dev:celular`: abre na rede (para o celular) com https e certificado de teste,
// porque a câmera do navegador só funciona em https. O celular mostra um aviso no primeiro acesso.
// /api vai para o servidor em C# (server/DwOps.Api, `dotnet run`, porta 5080).
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'celular' ? [basicSsl()] : [])],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:5080', changeOrigin: false },
    },
  },
}))
