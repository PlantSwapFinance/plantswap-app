import React from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardBody, CardFooter, CardHeader, Heading, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import type { DashboardLink } from '../sections'

interface MainCardProps {
  header: string
  mainLinks: DashboardLink[]
  footerLinks: DashboardLink[]
}

const MainCard: React.FC<MainCardProps> = ({ header, mainLinks, footerLinks }) => {
  const { t } = useTranslation()

  return (
    <Card mb="3vh">
      <CardHeader variant="blue">
        <Heading scale="lg" mb="2vh">
          {t(header)}
        </Heading>
      </CardHeader>
      <CardBody>
        {mainLinks.map(({ title, icon: Icon, path }) => (
          <Button
            key={path}
            variant="secondary"
            p="2vh"
            pt="4vh"
            pb="4vh"
            m="1vh"
            startIcon={<Icon width="18px" color="textSubtle" mr="4px" />}
            as={RouterLink}
            to={`/dashboard/${path}`}
          >
            <Text fontSize="2.5vh" bold>
              {t(title)}
            </Text>
          </Button>
        ))}
      </CardBody>
      <CardFooter>
        {footerLinks.map(({ title, icon: Icon, path }) => (
          <Button
            key={path}
            variant="secondary"
            p="2vh"
            m="2vh"
            startIcon={<Icon width="18px" color="textSubtle" mr="4px" />}
            as={RouterLink}
            to={`/dashboard/${path}`}
          >
            <Text fontSize="2.5vh" color="primary" bold>
              {t(title)}
            </Text>
          </Button>
        ))}
      </CardFooter>
    </Card>
  )
}

export default MainCard
