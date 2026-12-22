/** Older iPhones and iPads: fill in what their browser lacks, so they see the same invitation. */

export const legacy = { png: false, mask: false }

const canWebp = () =>
  new Promise<boolean>((done) => {
    const i = new Image()
    i.onload = () => done(i.width === 1)
    i.onerror = () => done(false)
    i.src = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  })

export async function prepareOldPhones() {
  legacy.png = !(await canWebp())
  legacy.mask = !(window.CSS && CSS.supports && (CSS.supports('clip-path', 'path("M0 0H1V1Z")') || CSS.supports('-webkit-clip-path', 'path("M0 0H1V1Z")')))
  if (legacy.png) document.documentElement.classList.add('no-webp')
  if (!('ResizeObserver' in window)) {
    // enough for this page: measure once, and again when the screen turns
    ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      cb: () => void
      constructor(cb: () => void) {
        this.cb = () => window.setTimeout(cb, 60)
      }
      observe() {
        this.cb()
        window.addEventListener('resize', this.cb)
        window.addEventListener('load', this.cb)
      }
      unobserve() {}
      disconnect() {
        window.removeEventListener('resize', this.cb)
        window.removeEventListener('load', this.cb)
      }
    }
  }
}

/** Address of a picture, in a format this phone can read. */
export const picture = (path: string) => (legacy.png ? `${import.meta.env.BASE_URL}legacy/${path}.png` : `${import.meta.env.BASE_URL}${path}.webp`)

/** Cut a sheet to `d`. Phones without path clipping get the same shape as a mask. */
export function cutTo(d: string, w: number, h: number) {
  if (!legacy.mask) return { clipPath: `path('${d}')`, WebkitClipPath: `path('${d}')` }
  const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><path d='${d}'/></svg>`)}")`
  return { WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }
}
