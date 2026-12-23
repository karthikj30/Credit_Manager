import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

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
          script += `<script type="module">${file.code.replace(/<\/script/gi, '<\\/script')}</script>`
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

export default defineConfig({ base: './', plugins: [react(), singleFile()] })
