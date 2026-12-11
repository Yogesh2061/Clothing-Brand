export const brand = {
  name: 'AFTERHOURS',
  tagline: 'Beyond the ordinary',
  title: 'Afterhours, heavyweight clothing and sneakers',
  description: 'Heavyweight jackets, tees, denim and sneakers. Grab a piece off the rail and turn it round before you buy.',
  /** Shown on the contact page, and Instagram in the footer, once filled in. Instagram is the name without the @. */
  contact: { email: '', instagram: '' },
  currency: 'usd',
  locale: 'en-US',
}

export const money = (cents: number) =>
  new Intl.NumberFormat(brand.locale, {
    style: 'currency',
    currency: brand.currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100)
