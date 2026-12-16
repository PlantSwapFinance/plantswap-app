import React from 'react'
import styled from 'styled-components'
import PageSection from 'components/PageSection'
import useTheme from 'hooks/useTheme'
import Hero from './components/Hero'
import PlantDataRow from './components/PlantDataRow'
import ActionCards from './components/ActionCards'
import DevelopmentFundLink from './components/DevelopmentFundLink'

const StyledHeroSection = styled(PageSection)`
  padding-top: 16px;

  ${({ theme }) => theme.mediaQueries.md} {
    padding-top: 48px;
  }
`

const Foundation: React.FC = () => {
  const { theme } = useTheme()

  const ContentContainerStyles = { margin: '0', width: '100%', maxWidth: '968px' }

  return (
    <>
      <StyledHeroSection
        innerProps={{ style: { margin: '0', width: '100%' } }}
        background={
          theme.isDark
            ? 'radial-gradient(103.12% 50% at 50% 50%, #4D2419 0%, #2D221F 100%)'
            : 'linear-gradient(139.73deg, #FFFFFF 0%, #71BE63 100%)'
        }
        index={2}
        hasCurvedDivider={false}
      >
        <Hero />
      </StyledHeroSection>
      <PageSection
        innerProps={{ style: ContentContainerStyles }}
        background={theme.colors.background}
        index={2}
        hasCurvedDivider={false}
      >
        <PlantDataRow />
        <ActionCards />
        <DevelopmentFundLink />
      </PageSection>
    </>
  )
}

export default Foundation
