/**
 * One invitation, three guest lists. The address decides which card a guest opens:
 *   /                 both events
 *   /nikkah-shendi    Nikkah & Shendi only
 *   /walima           Walima only
 * The page title and WhatsApp preview for each are in versions.json (written into the HTML at build time).
 */
export type Version = 'both' | 'nikkah-shendi' | 'walima'

const first = window.location.pathname.split('/').filter(Boolean)[0]
export const version: Version = first === 'nikkah-shendi' || first === 'walima' ? first : 'both'
