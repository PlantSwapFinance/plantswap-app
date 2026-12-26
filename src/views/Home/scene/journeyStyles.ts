import styled from 'styled-components'

/**
 * Selectors for page styles that depend on the journey. The home page sets
 * `data-journey` on its root (see useJourney), so with the journey off none
 * of these rules match and the page looks as it does without it.
 */
export const JOURNEY_ON = `[data-journey='on'] &`

/** Also matches before the scene is ready and after it failed, so the page never changes size under the visitor. */
export const JOURNEY_SIZED = `[data-journey='pending'] &, [data-journey='on'] &, [data-journey='failed'] &`

/** For text links inside a JourneyScrim. */
export const JOURNEY_LINK_CLASS = 'journey-link'

/** A soft panel behind a block of text, to keep it readable over the moving scene. */
export const JourneyScrim = styled.div`
  ${JOURNEY_ON} {
    position: relative;

    &::before {
      content: '';
      position: absolute;
      inset: -52px -72px;
      z-index: -1;
      border-radius: 140px;
      background: ${({ theme }) => theme.colors.background};
      opacity: 0.9;
      filter: blur(34px);
      pointer-events: none;
    }

    /* The usual link green misses AA contrast on the dark scrim. */
    .${JOURNEY_LINK_CLASS} {
      color: ${({ theme }) => theme.colors.primaryText};
    }
  }
`
