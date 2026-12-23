import { defineConfig, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Locks the published page: the browser itself refuses any network request from it, so a report cannot leave the
 * device even if a library misbehaved. Only the Google Fonts style sheet and fonts are allowed.
 */
const POLICY = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; worker-src blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"
const lock = (): Plugin => ({
  name: 'lock', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }],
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

/** Runs api/rates.js during `npm run dev` and `npm run preview`, the way Vercel does on the live site. */
const rates = (): Plugin => {
  const serve = (server: Pick<ViteDevServer, 'middlewares'>) => { server.middlewares.use('/api/rates', async (req, res) => { await (await import('./api/rates.js')).default(req, res) }) }
  return { name: 'rates', configureServer: serve, configurePreviewServer: serve }
}

/** `vite build` makes the website. `vite build --mode single` makes one file that opens with a double-click. */
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), lock(), rates(), ...(mode === 'single' ? [singleFile()] : [])],
  build: mode === 'single'
    ? { outDir: 'dist-single', rolldownOptions: { output: { codeSplitting: false } } }
    : { chunkSizeWarningLimit: 2500 },
}))
