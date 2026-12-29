import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import versions from './versions.json' with { type: 'json' }

type Page = typeof versions.both
const esc = (s: string) => s.replace(/&/g, '&amp;')
const fill = (html: string, v: Page) =>
  html
    .replace(/%TITLE%/g, esc(v.title))
    .replace(/%PREVIEW%/g, esc(v.preview))
    .replace(/%DESCRIPTION%/g, esc(v.description))
    .replace(/%URL%/g, `${versions.site}/${v.path}`)
    .replace(/%IMAGE%/g, `${versions.site}/${v.image}`)

/** Writes one HTML page per guest list, so WhatsApp reads the right title and picture for each link. */
const guestLists = (): Plugin => {
  let out = 'dist'
  return {
    name: 'guest-lists',
    configResolved: (c) => void (out = path.resolve(c.root, c.build.outDir)),
    transformIndexHtml: { order: 'post', handler: (html, ctx) => (ctx.server ? fill(html, versions.both) : html) },
    closeBundle() {
      const file = path.join(out, 'index.html')
      if (!fs.existsSync(file)) return
      const html = fs.readFileSync(file, 'utf8')
      for (const v of [versions['nikkah-shendi'], versions.walima, versions.both]) {
        fs.mkdirSync(path.join(out, v.path), { recursive: true })
        fs.writeFileSync(path.join(out, v.path, 'index.html'), fill(html, v))
      }
    },
  }
}

// The site lives at the root of its domain; /nikkah-shendi and /walima share its files.
export default defineConfig({
  base: '/',
  // old phones and in-app browsers included
  build: { target: ['es2018', 'chrome70', 'safari12'], cssTarget: ['chrome70', 'safari12'] },
  plugins: [react(), guestLists()],
})
