import React, { useState } from 'react'
import styled, { keyframes } from 'styled-components'
import { Box, Flex, Heading, Link, Button } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ConnectWalletButton from 'components/ConnectWalletButton'
import use3DCapability from 'hooks/use3DCapability'
import useTheme from 'hooks/useTheme'
import { SlideSvgDark, SlideSvgLight } from './SlideSvg'
import { getSrcSet } from './CompositeImage'
import FoundationPlanet from '../planet/FoundationPlanet'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const flyingAnim = () => keyframes`
  from {
    transform: translate(0,  0px);
  }
  50% {
    transform: translate(-5px, -5px);
  }
  to {
    transform: translate(0, 0px);
  }  
`

const BgWrapper = styled.div`
  z-index: -1;
  overflow: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
  bottom: 0px;
  left: 0px;
`

const InnerWrapper = styled.div`
  position: absolute;
  width: 100%;
  bottom: -3px;
`

const BunnyWrapper = styled.div`
  width: 100%;
  animation: ${flyingAnim} 3.5s ease-in-out infinite;
`

const PlanetFallback = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    width: 100%;
    height: auto;
  }
`

const imagePath = '/images/foundation/planet/'
const imageSrc = 'planet'

const Hero: React.FC<{ inValley?: boolean }> = ({ inValley = false }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { theme } = useTheme()
  const capability = use3DCapability()
  const [planetFailed, setPlanetFailed] = useState(false)
  const showPlanet = capability !== 'off' && !planetFailed

  const image = (
    <img src={`${imagePath}${imageSrc}.png`} srcSet={getSrcSet(imagePath, imageSrc)} alt={t('Help the Planet')} />
  )

  return (
    <>
      {!inValley && (
        <BgWrapper>
          <InnerWrapper>{theme.isDark ? <SlideSvgDark width="100%" /> : <SlideSvgLight width="100%" />}</InnerWrapper>
        </BgWrapper>
      )}
      <Flex
        position="relative"
        // The planet comes with text and links of its own: on phones it goes below the title, not above.
        flexDirection={[showPlanet ? 'column' : 'column-reverse', null, null, 'row']}
        alignItems={[showPlanet ? 'stretch' : 'flex-end', null, null, 'center']}
        justifyContent="center"
      >
        <Flex flex="1" flexDirection="column">
          <Heading as="h1" scale="xxl" color="secondary" mb="24px">
            {t('Decentralize ecological foundation')}
          </Heading>
          <Heading scale="md" mb="24px">
            {t(
              'Gardeners build an open list of ecological non-profits, check their trustworthiness and decide where donations go.',
            )}
          </Heading>
          <Flex>
            {account ? (
              <Link href="/foundation/proposal/create">
                <Button>{t('Propose a non-profit')}</Button>
              </Link>
            ) : (
              <ConnectWalletButton />
            )}
          </Flex>
        </Flex>
        {showPlanet ? (
          <Box flex="1" mt={['32px', null, null, '0']} ml={[null, null, null, '32px']}>
            <FoundationPlanet
              fallback={<PlanetFallback>{image}</PlanetFallback>}
              onUnavailable={() => setPlanetFailed(true)}
            />
          </Box>
        ) : (
          <Flex
            height={['192px', null, null, '100%']}
            width={['192px', null, null, '100%']}
            flex={[null, null, null, '1']}
            mb={['24px', null, null, '0']}
            position="relative"
          >
            <BunnyWrapper>{image}</BunnyWrapper>
          </Flex>
        )}
      </Flex>
    </>
  )
}

export default Hero
