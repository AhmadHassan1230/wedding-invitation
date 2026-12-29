// Renders the static invitations from the live components:
//
//   node scripts/render-cards.mjs
//
//   whatsapp-invites/nikkah-shendi.png|jpg   1080 × 2320
//   whatsapp-invites/walima.png|jpg          1080 × 2320
//   public/og.jpg (+ dist/og.jpg)            1200 × 630 link preview
//
// Builds the site, serves dist/ with `vite preview`, screenshots each
// ?card=… view in headless Chrome, then stops the preview server.
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 5465
const OUT = path.join(ROOT, 'whatsapp-invites')

const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' })

console.log('Building…')
run('npx', ['vite', 'build', '--logLevel', 'warn'])

const preview = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
})
const stop = () => preview.kill('SIGTERM')
process.on('exit', stop)

// Wait for the preview server
for (let i = 0; i < 50; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/`)
    if (r.ok) break
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 200))
}

async function shoot(card, w, h, pngPath, at = '') {
  const url = `http://127.0.0.1:${PORT}/${at}?card=${card}`
  const tmp = `/tmp/dw-card-${card}${at.replace('/', '')}.png`
  await fs.rm(tmp, { force: true })
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--user-data-dir=/tmp/dw-cards-profile',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=2',
      `--window-size=${w},${h}`,
      '--virtual-time-budget=20000',
      `--screenshot=${tmp}`,
      url,
    ],
    { stdio: 'ignore' },
  )
  await fs.copyFile(tmp, pngPath)
}

await fs.mkdir(OUT, { recursive: true })
for (const [card, name] of [
  ['shendi', 'nikkah-shendi'],
  ['walima', 'walima'],
]) {
  const png = path.join(OUT, `${name}.png`)
  await shoot(card, 540, 1160, png)
  await sharp(png).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(OUT, `${name}.jpg`))
  console.log(`  ${name}.png / .jpg`)
}

// WhatsApp link previews, one per guest list (names in versions.json)
const { site: _, ...lists } = JSON.parse(await fs.readFile(path.join(ROOT, 'versions.json'), 'utf8'))
for (const { path: list, image } of Object.values(lists)) {
  const at = list ? `${list}/` : ''
  const name = image.replace('.jpg', '')
  const png = path.join(OUT, 'og.png')
  await shoot('og', 600, 315, png, at)
  const jpg = path.join(ROOT, `public/${name}.jpg`)
  await sharp(png).jpeg({ quality: 70, progressive: false }).toFile(jpg)
  await fs.copyFile(jpg, path.join(ROOT, `dist/${name}.jpg`))
  await fs.rm(png)
  console.log(`  public/${name}.jpg`)
}

stop()
console.log('Done.')
