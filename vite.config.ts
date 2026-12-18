import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// Note: the Cloudflare Vite plugin was removed because the installed version
// refuses to build alongside the placeholder wrangler.jsonc (it requires a
// `cloudflare.config.ts` migration). Re-add it when Cloudflare deployment is
// configured for real; `wrangler.jsonc` + `server/index.ts` are kept as-is.

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		vue(),
		vueDevTools(),
		tailwindcss(),
	],
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url))
		},
	},
	server: {
		host: '0.0.0.0',
		port: 3000,
		allowedHosts: true,
		proxy: {
			'/v1': {
				target: process.env.VITE_DEV_API_PROXY ?? 'http://127.0.0.1:8787',
				changeOrigin: true,
			},
			'/api': {
				target: process.env.VITE_DEV_DOMAINS_PROXY ?? 'http://127.0.0.1:3001',
				changeOrigin: true,
			},
		},
	},
	preview: {
		host: '0.0.0.0',
		port: 3000,
		allowedHosts: true,
	},
})
