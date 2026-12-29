import React, { useEffect, useState } from 'react'
import Page from 'components/Layout/Page'
import Divider from 'components/Divider'
import PageHeader from 'components/PageHeader'
import { Button, Heading, Flex, EndPage, Skeleton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ProposalCard from './components/ProposalCard'
import { fetchSnapshotProposals, SnapshotProposal, SNAPSHOT_SPACE_URL } from './snapshot'

const Vote = () => {
  const { t } = useTranslation()
  const [proposals, setProposals] = useState<SnapshotProposal[] | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchSnapshotProposals()
      .then((result) => {
        if (!cancelled) setProposals(result)
      })
      .catch((error) => {
        console.error('Failed to load Snapshot proposals', error)
        if (!cancelled) setHasError(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Vote')}
            </Heading>
            <Heading scale="lg" color="text">
              {t('Vote on proposals to choose the future of PlantSwap')}
              <br />
              {t('when you hold PLANT in your wallet')}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img
              src="/images/roadmap.svg"
              alt={t('Gardens')}
              width={600}
              height={315}
              loading="lazy"
              decoding="async"
            />
          </Flex>
        </Flex>
      </PageHeader>
      <Page>
        <Flex alignItems="center" justifyContent="space-between" flexWrap="wrap" mb="24px">
          <Heading as="h2" scale="lg" mr="16px" mb="8px">
            {t('Proposals')}
          </Heading>
          <Button
            as="a"
            href={SNAPSHOT_SPACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            scale="sm"
            mb="8px"
          >
            {t('Open space on Snapshot')}
          </Button>
        </Flex>
        {hasError && (
          <Text mb="24px">
            {t('Proposals could not be loaded right now. You can still see and vote on them on Snapshot.')}
          </Text>
        )}
        {!hasError && proposals === null && (
          <>
            <Skeleton height="220px" mb="24px" />
            <Skeleton height="220px" mb="24px" />
          </>
        )}
        {proposals?.length === 0 && <Text mb="24px">{t('No proposals yet.')}</Text>}
        {proposals?.map((proposal) => (
          <ProposalCard key={proposal.id} proposal={proposal} />
        ))}
      </Page>
      <Divider />
      <EndPage />
    </>
  )
}

export default Vote
