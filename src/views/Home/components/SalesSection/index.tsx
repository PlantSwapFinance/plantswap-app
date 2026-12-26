import React from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Flex, Text, Button, Link } from '@plantswap/uikit'
import TextLink from 'components/Links/TextLink'
import { useTranslation } from 'contexts/Localization'
import CompositeImage, { CompositeImageProps } from '../CompositeImage'
import PurpleWordHeading from '../PurpleWordHeading'
import { JOURNEY_LINK_CLASS, JourneyScrim } from '../../scene/journeyStyles'

interface SalesSectionButton {
  to: string
  text: string
  external: boolean
}

export interface SalesSectionProps {
  headingText: string
  bodyText: string
  reverse: boolean
  primaryButton: SalesSectionButton
  secondaryButton: SalesSectionButton
  images: CompositeImageProps
  /** Keeps the space of the images but leaves it empty, for a background that shows its own. */
  imagesHidden?: boolean
}

const SalesSection: React.FC<SalesSectionProps> = (props) => {
  const { t } = useTranslation()

  const { headingText, bodyText, reverse, primaryButton, secondaryButton, images, imagesHidden } = props

  const headingTranslatedText = t(headingText)
  const bodyTranslatedText = t(bodyText)

  return (
    <Flex flexDirection="column">
      <Flex
        flexDirection={['column-reverse', null, null, reverse ? 'row-reverse' : 'row']}
        alignItems={['flex-end', null, null, 'center']}
        justifyContent="center"
      >
        <JourneyScrim
          as={Flex}
          flexDirection="column"
          flex="1"
          ml={[null, null, null, reverse && '64px']}
          mr={[null, null, null, !reverse && '64px']}
          alignSelf={['flex-start', null, null, 'center']}
        >
          <PurpleWordHeading text={headingTranslatedText} />
          <Text color="textSubtle" mb="24px">
            {bodyTranslatedText}
          </Text>
          <Flex>
            {primaryButton.external ? (
              <Button as="a" href={primaryButton.to} target="_blank" rel="noreferrer noopener" mr="16px">
                <Text color="card" bold fontSize="16px">
                  {t(primaryButton.text)}
                </Text>
              </Button>
            ) : (
              <Button as={RouterLink} to={primaryButton.to} mr="16px">
                <Text color="card" bold fontSize="16px">
                  {t(primaryButton.text)}
                </Text>
              </Button>
            )}
            {secondaryButton.external ? (
              <Link className={JOURNEY_LINK_CLASS} external href={secondaryButton.to}>
                {t(secondaryButton.text)}
              </Link>
            ) : (
              <TextLink className={JOURNEY_LINK_CLASS} to={secondaryButton.to}>
                {t(secondaryButton.text)}
              </TextLink>
            )}
          </Flex>
        </JourneyScrim>
        <Flex
          height={['192px', null, null, '100%']}
          width={['192px', null, null, '100%']}
          flex={[null, null, null, '1']}
          mb={['24px', null, null, '0']}
        >
          <CompositeImage {...images} hidden={imagesHidden} />
        </Flex>
      </Flex>
    </Flex>
  )
}

export default SalesSection
