import React, { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { Box, Flex, Heading, Button } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import HeroSlide from 'components/HeroSlide'
import ConnectWalletButton from 'components/ConnectWalletButton'
import use3DCapability from 'hooks/use3DCapability'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getImageUrl, getSrcSet } from 'utils/imageSrcSet'
import FoundationPlanet from '../planet/FoundationPlanet'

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
  const capability = use3DCapability()
  const [planetFailed, setPlanetFailed] = useState(false)
  const showPlanet = capability !== 'off' && !planetFailed

  const image = (
    <img src={getImageUrl(imagePath, imageSrc)} srcSet={getSrcSet(imagePath, imageSrc)} alt={t('Help the Planet')} />
  )

  return (
    <>
      {!inValley && <HeroSlide />}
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
              <Button as={RouterLink} to="/foundation/proposal/create">
                {t('Propose a non-profit')}
              </Button>
            ) : (
              <ConnectWalletButton />
            )}
          </Flex>
        </Flex>
        {showPlanet ? (
          <Box style={{ flex: 1 }} mt={['32px', null, null, '0']} ml={[null, null, null, '32px']}>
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
