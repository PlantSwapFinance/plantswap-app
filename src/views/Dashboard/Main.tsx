import React from 'react'
import { Card, CardBody, CardHeader, Heading, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import MainCard from './components/MainCard'
import { DASHBOARD_SECTIONS } from './sections'

/** The dashboard home: one card per section holding a page the user can open. */
const Main: React.FC<{ pages: Set<string> }> = ({ pages }) => {
  const { t } = useTranslation()

  return (
    <Card mb="32px">
      <CardHeader>
        <Heading scale="lg" mb="8px">
          {t('Dashboard')}
        </Heading>
        <Text as="p">{t('The list all the main section of the Dashboard')}</Text>
      </CardHeader>
      <CardBody>
        {DASHBOARD_SECTIONS.map(({ header, links }) => {
          const granted = links.filter(({ access }) => pages.has(access))
          if (granted.length === 0) return null
          return (
            <MainCard
              key={header}
              header={header}
              mainLinks={granted.flatMap(({ main }) => main)}
              footerLinks={granted.flatMap(({ footer }) => footer)}
            />
          )
        })}
      </CardBody>
    </Card>
  )
}

export default Main
