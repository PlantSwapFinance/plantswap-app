import { SalesSectionProps } from '.'

export const proposeSectionData: SalesSectionProps = {
  headingText: 'Propose ecological foundations worthy of our donations',
  bodyText:
    'The first step in the process is to create an open list of ecological foundations, that every Gardener can help complete or validate the trustworthiness of the participant.',
  reverse: false,
  primaryButton: {
    to: '/foundation/proposal/create',
    text: 'Propose a ecological non-profit',
    external: false,
  },
  secondaryButton: {
    to: '/foundation',
    text: 'Validate proposals',
    external: true,
  },

  images: {
    path: '/images/foundation/plant/',
    attributes: [
      { src: 'top-right', alt: 'Small 3d plant' },
    ],
  },
}

export const donateSectionData: SalesSectionProps = {
  headingText: 'Donate to the Plantswap Development foundation',
  bodyText: 'Help to raise even more capital by doing a donation. The token collected will be sent to community-approved ecological foundations.',
  reverse: true,
  primaryButton: {
    to: '/foundation/donate',
    text: 'Donate',
    external: false,
  },
  secondaryButton: {
    to: '/contact-us',
    text: 'Others way to contribute',
    external: false,
  },
  images: {
    path: '/images/foundation/donation/',
    attributes: [
      { src: 'RoundLove', alt: 'Folder with cake token' },
      { src: 'HandsWithLove', alt: 'Pie chart' },
      { src: 'HandWithTree', alt: 'Stocks chart' },
    ],
  },
}
export const buySectionData: SalesSectionProps = {
  headingText: 'Buy tokens at a fixed price',
  bodyText:
    'The foundation sells the tokens it collects from its share of the pool rewards at a fixed price, potentially below market. No slippage for you, and no pressure on the liquidity pools.',
  reverse: false,
  primaryButton: {
    to: '/foundation/buy',
    text: 'Buy at fixed price',
    external: false,
  },
  secondaryButton: {
    to: '/foundation',
    text: 'Others way to contribute',
    external: true,
  },
  images: {
    path: '/images/foundation/plant/',
    attributes: [{ src: 'top-right', alt: 'Small 3d plant' }],
  },
}
