import React from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  Button,
  ButtonMenu,
  ButtonMenuItem,
  Card,
  CardBody,
  CardHeader,
  ChevronLeftIcon,
  Flex,
  Heading,
  OpenNewIcon,
  Text,
  useModal,
} from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useLoader from 'hooks/useLoader'
import EntityForm, { EntityFormModal } from './components/EntityForm'
import EntityList from './components/EntityList'
import type { AdminEntity, EntityValues } from './entities/types'

interface EntityPageProps<Values extends EntityValues> {
  entity: AdminEntity<Values>
  tabs: AdminEntity<EntityValues>[]
}

/** The link back to the dashboard and the tabs of the related entities. */
const EntityTabs: React.FC<{ activePath: string; tabs: AdminEntity<EntityValues>[] }> = ({ activePath, tabs }) => {
  const { t } = useTranslation()

  return (
    <>
      <Flex mb="24px">
        <RouterLink to="/dashboard">
          <Flex alignItems="center">
            <ChevronLeftIcon color="primary" />
            <Text color="primary">{t('Dashboard')}</Text>
          </Flex>
        </RouterLink>
      </Flex>
      <Flex mb="24px" justifyContent="center">
        <ButtonMenu activeIndex={tabs.findIndex(({ path }) => path === activePath)} variant="subtle" scale="sm">
          {tabs.map(({ path, text }) => (
            <ButtonMenuItem key={path} as={RouterLink} to={`/dashboard/${path}`}>
              {t(text.title)}
            </ButtonMenuItem>
          ))}
        </ButtonMenu>
      </Flex>
    </>
  )
}

/** Lists the rows of an entity, with a button to create one. */
export const EntityListPage = <Values extends EntityValues>({ entity, tabs }: EntityPageProps<Values>) => {
  const { t } = useTranslation()
  const { data: rows, failed, reload } = useLoader(entity.api.readAll)
  const [onPresentCreate] = useModal(<EntityFormModal entity={entity} onSaved={reload} />)

  return (
    <>
      <EntityTabs activePath={entity.path} tabs={tabs} />
      <Card mb="32px">
        <CardHeader>
          <Flex alignItems="center" justifyContent="space-between">
            <div>
              <Heading scale="lg" mb="8px">
                {t(entity.text.title)}
              </Heading>
              <Text as="p">{t(entity.text.description)}</Text>
            </div>
            <Button
              variant="subtle"
              p={2}
              m={2}
              mr={10}
              startIcon={<OpenNewIcon width="18px" color="primary" mr="4px" />}
              onClick={onPresentCreate}
            >
              {t(entity.text.create)}
            </Button>
          </Flex>
        </CardHeader>
        <CardBody>
          <EntityList entity={entity} rows={rows} failed={failed} reload={reload} />
        </CardBody>
      </Card>
    </>
  )
}

/** The creation form on its own page, which the dashboard links to. Leads to the list once saved. */
export const EntityCreatePage = <Values extends EntityValues>({ entity, tabs }: EntityPageProps<Values>) => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <>
      <EntityTabs activePath={entity.path} tabs={tabs} />
      <Card mb="32px">
        <CardHeader>
          <Heading as="h3" fontSize="20px" mb="8px">
            {t(entity.text.create)}
          </Heading>
        </CardHeader>
        <CardBody>
          <EntityForm entity={entity} onSaved={() => navigate(`/dashboard/${entity.path}`)} />
        </CardBody>
      </Card>
    </>
  )
}
