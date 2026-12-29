// Single source of truth for every guest-facing detail.
// The live invitation and the WhatsApp cards both read from this file.

import { version, type Version } from './version'

export type Contact = { name: string; display: string; tel: string }

export type WeddingEvent = {
  id: 'shendi' | 'walima'
  hosts: string[]
  title: string[]
  ofTheir: string
  first: string
  second: string
  childOf: string
  parents: string[]
  /** ISO start and end, Pakistan time */
  start: string
  end: string
  dayName: string
  day: string
  ordinal: string
  month: string
  year: string
  time: string
  venue: string
  city: string
  address: string[]
  mapsUrl: string
  rsvp: Contact[]
}

const intros: Record<Version, { line: string; dates: string; places: string }> = {
  both: {
    line: 'With the blessings of Allah and the love of their families, we invite you to celebrate the Nikkah, Shendi & Walima of',
    dates: '29 & 31 January 2027',
    places: 'Islamabad & Faisalabad',
  },
  'nikkah-shendi': {
    line: 'With the blessings of Allah and the love of their families, we invite you to join us on the special occasion of the Nikkah & Shendi of',
    dates: '29 January 2027',
    places: 'Islamabad',
  },
  walima: {
    line: 'With the blessings of Allah and the love of their families, we invite you to join us on the special occasion of the Walima of',
    dates: '31 January 2027',
    places: 'Faisalabad',
  },
}

export const intro = { bride: 'Diya', groom: 'Waleed', ...intros[version] }

export const shendi: WeddingEvent = {
  id: 'shendi',
  hosts: ['Mr. & Mrs. Zeejah Fazli'],
  title: ['Nikkah', '& Shendi'],
  ofTheir: 'of their beloved daughter',
  first: 'Diya Zeejah',
  second: 'Waleed Khan',
  childOf: 'son of',
  parents: ['Mr. & Mrs. Jamshed Ayaz Khan'],
  start: '2027-01-29T14:00:00+05:00',
  end: '2027-01-29T19:00:00+05:00',
  day: '29',
  ordinal: 'th',
  dayName: 'Friday',
  month: 'January',
  year: '2027',
  time: '2:00 PM – 7:00 PM',
  venue: 'The Rock Musicarium',
  city: 'Islamabad',
  address: ['Phase 2, Rawal Lake, Plot 9,', 'Naval Sailing Club Road,', 'Lake View Park, Islamabad, Pakistan'],
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Rock+Musicarium+Lake+View+Park+Islamabad',
  rsvp: [
    { name: 'Saqib Kakar', display: '0333-3959999', tel: '+923333959999' },
    { name: 'Zeeshan Fazli', display: '0334-5123404', tel: '+923345123404' },
    { name: 'Raahim Zeejah', display: '0346-5101234', tel: '+923465101234' },
  ],
}

/** The three moments guests plan around, in the order of the day. */
export const moments = [
  { id: 'nikkah', title: 'Nikkah Signing', time: '2:30 PM' },
  { id: 'lunch', title: 'Lunch', time: '3:30 PM' },
  { id: 'rukhsati', title: 'Rukhsati', time: '6:30 PM' },
]

/** Shown on the venue card, so guests know when to be there. */
export const baraat = 'Baraat arrival 2:00 PM'

export const palette = {
  ladies: [
    { name: 'Dusty Pink', color: '#CF9DA3' },
    { name: 'Blush', color: '#EDCBC6' },
    { name: 'Sage', color: '#A5B29B' },
    { name: 'Peach', color: '#EEC3A6' },
    { name: 'Champagne', color: '#E5D2B1' },
    { name: 'Ivory', color: '#FBF6EC' },
  ],
  gentlemen: [
    { name: 'Ivory', color: '#FBF6EC' },
    { name: 'Boski', color: '#E9DABB' },
    { name: 'Beige', color: '#CDB595' },
    { name: 'Brown', color: '#8A6A50' },
  ],
  gentlemenNote: 'Ivory or boski, with a beige or brown coat',
  note: 'Light shades, for a celebration in the daylight',
}

export const walima: WeddingEvent = {
  id: 'walima',
  hosts: ['Mr. & Mrs. Jamshed Ayaz Khan'],
  title: ['Walima'],
  ofTheir: 'of their beloved son',
  first: 'Waleed Khan',
  second: 'Diya Zeejah',
  childOf: 'daughter of',
  parents: ['Mr. & Mrs. Zeejah Fazli'],
  start: '2027-01-31T13:00:00+05:00',
  end: '2027-01-31T17:00:00+05:00',
  day: '31',
  ordinal: 'st',
  dayName: 'Sunday',
  month: 'January',
  year: '2027',
  time: '1:00 PM – 5:00 PM',
  venue: 'Naturals',
  city: 'Faisalabad',
  address: ['Naturals Road, Off Canal Expressway,', 'Faisalabad, Pakistan'],
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Naturals+Club+%26+Resort+Canal+Expressway+Faisalabad',
  rsvp: [
    { name: 'Nosher Khan', display: '0344-7866004', tel: '+923447866004' },
    { name: 'Hamza Khan', display: '0321-6647472', tel: '+923216647472' },
  ],
}

export const walimaDay = [
  { title: 'Guest Arrival & Welcome', time: 'from 1:00 PM' },
  { title: 'Lunch', time: '3:30 PM' },
]

export const closing = [
  ['Your presence and prayers', version === 'both' ? 'will make these celebrations' : 'will make this celebration', 'even more special.'],
  ['We look forward to sharing', 'these moments with you.'],
]
