import { css, keyframes } from 'styled-components'

const rise = keyframes`
  from {
    opacity: 0;
    transform: translateY(36px);
  }
  to {
    opacity: 1;
    transform: none;
  }
`

/**
 * Text that rises as it scrolls into view. The browser runs it from the
 * scroll position alone, so it needs no script and never lags behind. Where
 * that is not supported, or under reduced motion, the text is simply there.
 */
export const reveal = css`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${rise} linear both;
      animation-timeline: view();
      animation-range: entry 5% entry 75%;
    }
  }
`
