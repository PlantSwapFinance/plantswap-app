import styled from 'styled-components'
import { Flex } from '@plantswap/uikit'

/** A row of key figures: three to a line on phones, all `$columns` of them on wider screens. */
export const StatRow = styled.div<{ $columns: number }>`
  display: grid;
  grid-gap: 8px;
  margin-top: 24px;
  grid-template-columns: repeat(3, auto);

  ${({ theme }) => theme.mediaQueries.sm} {
    grid-gap: 16px;
  }

  ${({ theme }) => theme.mediaQueries.md} {
    grid-gap: 32px;
    grid-template-columns: repeat(${({ $columns }) => $columns}, auto);
  }
`

/** One figure with a line on its left. `$noMobileBorder` is for the figure that starts a line on phones. */
export const StatColumn = styled(Flex)<{ $noMobileBorder?: boolean }>`
  flex-direction: column;
  ${({ $noMobileBorder, theme }) =>
    $noMobileBorder
      ? `${theme.mediaQueries.md} {
           padding: 0 16px;
           border-left: 1px ${theme.colors.inputSecondary} solid;
         }
       `
      : `border-left: 1px ${theme.colors.inputSecondary} solid;
         padding: 0 8px;
         ${theme.mediaQueries.sm} {
           padding: 0 16px;
         }
       `}
`
