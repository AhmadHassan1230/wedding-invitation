/**
 * Phones with enlarged system text (common in WhatsApp's own browser on Android) blow up the lettering
 * but not the card, so lines wrap and run into the border. The layout already scales to the screen;
 * this measures how much the phone is stretching type and cancels it out through `--fz`.
 */
export function keepTypeInScale() {
  const text = 'MMMMMMMMMMMMMMMMMMMM'
  const measure = () => {
    const probe = document.createElement('span')
    probe.textContent = text
    probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:400 40px Arial,sans-serif;letter-spacing:0'
    document.body.appendChild(probe)
    const shown = probe.getBoundingClientRect().width
    probe.remove()
    const c = document.createElement('canvas').getContext('2d')
    if (!c || !shown) return
    c.font = '400 40px Arial,sans-serif'
    const stretch = shown / c.measureText(text).width
    document.documentElement.style.setProperty('--fz', Math.abs(stretch - 1) > 0.02 ? String(Math.min(1.25, Math.max(0.5, 1 / stretch))) : '1')
  }
  measure()
  window.addEventListener('pageshow', measure)
}
