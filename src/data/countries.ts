// Countries offered for calendar events (Sveltia dropdown in
// public/admin/config.yml must list the same codes). `code` is ISO 3166-1
// alpha-2, lower case; the flag image is /flags/<code>.svg (from the MIT
// `flag-icons` set, 4:3). To add a country: add it here AND in config.yml,
// and copy its 4x3 SVG from flag-icons into public/flags/.

export const COUNTRIES: Record<string, { fi: string; en: string }> = {
  fi: { fi: 'Suomi', en: 'Finland' },
  se: { fi: 'Ruotsi', en: 'Sweden' },
  no: { fi: 'Norja', en: 'Norway' },
  dk: { fi: 'Tanska', en: 'Denmark' },
  ee: { fi: 'Viro', en: 'Estonia' },
  lv: { fi: 'Latvia', en: 'Latvia' },
  lt: { fi: 'Liettua', en: 'Lithuania' },
  pl: { fi: 'Puola', en: 'Poland' },
  de: { fi: 'Saksa', en: 'Germany' },
  nl: { fi: 'Alankomaat', en: 'Netherlands' },
  be: { fi: 'Belgia', en: 'Belgium' },
  lu: { fi: 'Luxemburg', en: 'Luxembourg' },
  fr: { fi: 'Ranska', en: 'France' },
  gb: { fi: 'Iso-Britannia', en: 'United Kingdom' },
  ie: { fi: 'Irlanti', en: 'Ireland' },
  es: { fi: 'Espanja', en: 'Spain' },
  pt: { fi: 'Portugali', en: 'Portugal' },
  it: { fi: 'Italia', en: 'Italy' },
  sm: { fi: 'San Marino', en: 'San Marino' },
  ch: { fi: 'Sveitsi', en: 'Switzerland' },
  at: { fi: 'Itävalta', en: 'Austria' },
  cz: { fi: 'Tšekki', en: 'Czechia' },
  sk: { fi: 'Slovakia', en: 'Slovakia' },
  hu: { fi: 'Unkari', en: 'Hungary' },
  si: { fi: 'Slovenia', en: 'Slovenia' },
  hr: { fi: 'Kroatia', en: 'Croatia' },
  bg: { fi: 'Bulgaria', en: 'Bulgaria' },
  ro: { fi: 'Romania', en: 'Romania' },
  gr: { fi: 'Kreikka', en: 'Greece' },
  tr: { fi: 'Turkki', en: 'Türkiye' },
  us: { fi: 'Yhdysvallat', en: 'United States' },
  ca: { fi: 'Kanada', en: 'Canada' },
  mx: { fi: 'Meksiko', en: 'Mexico' },
  br: { fi: 'Brasilia', en: 'Brazil' },
  ar: { fi: 'Argentiina', en: 'Argentina' },
  za: { fi: 'Etelä-Afrikka', en: 'South Africa' },
  au: { fi: 'Australia', en: 'Australia' },
  nz: { fi: 'Uusi-Seelanti', en: 'New Zealand' },
  jp: { fi: 'Japani', en: 'Japan' },
  cn: { fi: 'Kiina', en: 'China' },
  th: { fi: 'Thaimaa', en: 'Thailand' },
  id: { fi: 'Indonesia', en: 'Indonesia' },
  my: { fi: 'Malesia', en: 'Malaysia' },
  in: { fi: 'Intia', en: 'India' },
  qa: { fi: 'Qatar', en: 'Qatar' },
  ae: { fi: 'Arabiemiirikunnat', en: 'United Arab Emirates' },
  sa: { fi: 'Saudi-Arabia', en: 'Saudi Arabia' },
};

/** Flag <img> src for a country code, or null when unknown/empty. */
export const flagSrc = (code?: string | null) =>
  code && COUNTRIES[code.toLowerCase()] ? `/flags/${code.toLowerCase()}.svg` : null;
