import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'

/** The sign-in service's own address is written inside its public key. */
export const clerkHost = (key = '') => { const m = key.match(/^pk_(?:test|live)_(.+)$/); const host = m ? Buffer.from(m[1], 'base64').toString().replace(/\$$/, '') : ''; return /^[a-z0-9.-]+$/.test(host) ? host : '' }

/**
 * Locks the published page: the browser itself refuses to connect anywhere except our own site (for the AI helper) and,
 * if sign-in is on, the sign-in service. The one-file copy may connect nowhere at all.
 */
export function policy(single: boolean, clerk: string): string {
  const own = single ? "'none'" : ["'self'", ...(clerk ? [`https://${clerk}`, 'https://*.protect.clerk.com:*'] : [])].join(' ')
  const extra = clerk && !single ? ` https://${clerk} https://challenges.cloudflare.com https://*.protect.clerk.com` : ''
  return [
    "default-src 'none'", `script-src 'self' 'unsafe-inline' blob:${extra}`, "worker-src 'self' blob:", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src data: https://fonts.gstatic.com',
    `img-src 'self' data: blob:${extra && ' https://img.clerk.com'}`, `connect-src ${own}`, ...(extra ? ['frame-src https://challenges.cloudflare.com https://*.protect.clerk.com'] : []), "form-action 'none'", "base-uri 'none'",
  ].join('; ')
}
/** Opens the connection to the sign-in service while the page is still loading, which saves a trip later. */
const early = (host: string): Plugin => ({
  name: 'early', transformIndexHtml: () => (host ? [{ tag: 'link', attrs: { rel: 'preconnect', href: `https://${host}`, crossorigin: '' }, injectTo: 'head' as const }] : []),
})
const lock = (content: string): Plugin => ({
  name: 'lock', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }],
})

/** Puts the script and styles inside index.html, so the whole app is one file you can email or double-click. */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset') return
      let html = String(page.source)
      let script = ''
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk') {
          // Vite fills in its preload lists after this step, and one file has nothing to preload.
          script += `<script type="module">${file.code.replace(/__VITE_PRELOAD__\w*/g, 'void 0').replace(/<\/script/gi, '<\\/script')}</script>`
          html = html.replace(new RegExp(`\\s*<script[^>]*${file.fileName}[^>]*></script>`), '')
        } else if (name.endsWith('.css')) {
          html = html.replace(new RegExp(`<link[^>]*${name}[^>]*>`), () => `<style>${file.source}</style>`)
        } else continue
        delete bundle[name]
      }
      // The script goes last so the page exists before it runs.
      page.source = html.replace('</body>', () => `${script}\n  </body>`)
    },
  }
}

/** Runs the functions in api/ during `npm run dev` and `npm run preview`, the way Vercel does on the live site. */
const functions = (): Plugin => {
  const serve = (server: Pick<ViteDevServer, 'middlewares'>) => {
    server.middlewares.use('/api/rates', async (req, res) => { await (await import('./api/rates.js')).default(req, res) })
    server.middlewares.use('/api/ask', async (req, res) => { await (await import('./api/ask.js')).default(req, res) })
  }
  return { name: 'functions', configureServer: serve, configurePreviewServer: serve }
}

/** `vite build` makes the website. `vite build --mode single` makes one file that opens with a double-click. */
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...[clerkHost(loadEnv(mode, process.cwd(), 'VITE_').VITE_CLERK_PUBLISHABLE_KEY)].flatMap((host) => [lock(policy(mode === 'single', host)), early(mode === 'single' ? '' : host)]), functions(), ...(mode === 'single' ? [singleFile()] : [])],
  build: mode === 'single'
    ? { outDir: 'dist-single', rolldownOptions: { output: { codeSplitting: false } } }
    : { chunkSizeWarningLimit: 2500 },
}))
