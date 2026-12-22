// Phone-size QA captures of the running dev server: node scripts/shots.mjs [width] [outdir]
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
const [, , W = '390', dir = '/tmp/dw-shots', url = 'http://localhost:5464/?open'] = process.argv
const H = +(process.env.H ?? (+W > 700 ? 800 : 780))
await fs.rm(dir, { recursive: true, force: true })
await fs.mkdir(dir, { recursive: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9333', '--hide-scrollbars', `--user-data-dir=${dir}/p`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let page
for (let i = 0; i < 40 && !page; i++) {
  await wait(250)
  page = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null)
}
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pend = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d.result) }
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: H, deviceScaleFactor: 2, mobile: +W < 700 })
await send('Page.navigate', { url })
await wait(3500)
const total = await js('document.documentElement.scrollHeight')
console.log('height', total, 'screens', (total / H).toFixed(1), 'overflowX', await js('document.documentElement.scrollWidth - innerWidth'))
let n = 0
console.log(await js(`JSON.stringify([...document.querySelectorAll('.ev__gap')].map((g) => { const b = g.closest('.scene').getBoundingClientRect(), r = g.getBoundingClientRect(); return [Math.round(r.top - b.top), Math.round(r.height)] }))`))
for (let y = 0; y < total - H + 1; y += Math.round(H * 0.62)) {
  await js(`window.scrollTo(0,${y})`)
  await wait(1700)
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })
  await fs.writeFile(`${dir}/${String(n++).padStart(2, '0')}.jpg`, Buffer.from(data, 'base64'))
}
await js(`window.scrollTo(0,${total})`)
await wait(1700)
await fs.writeFile(`${dir}/${String(n).padStart(2, '0')}.jpg`, Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'))
// Passage in motion, and the doors mid-swing
const shot = async (name) => fs.writeFile(`${dir}/${name}.jpg`, Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'))
for (let y = await js('scrollY'); y > 0; y -= 260) { await js(`scrollTo(0,${Math.max(0, y - 260)})`); await wait(30) }
await wait(300)
console.log('top', await js('scrollY'), 'sealed', await js("document.documentElement.className"))
await wait(3800)
await shot('z-closed-again')
await send('Page.navigate', { url: url.replace('?open', '') })
await wait(4600)
await shot('y0')
await js(`document.querySelector('.gate__hit').click()`)
for (const [i, t] of [650, 450, 1500].entries()) {
  await wait(t)
  await shot(`y${i + 1}`)
}
ws.close()
chrome.kill()
