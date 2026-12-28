import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { isError } from 'ethers'
import { ArrowBackIcon, Box, Button, Flex, Heading, Image, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import multicall from 'utils/multicall'
import { useTeams } from 'state/teams/hooks'
import { getFoundationNonProfitAddress } from 'utils/addressHelpers'
import plantswapFoundationNonProfitAbi from 'config/abi/plantswapFoundationNonProfit.json'
import Container from 'components/Layout/Container'
import PageLoader from 'components/Loader/PageLoader'
import Layout from 'components/Proposal/Layout'
import { ProposalTypeTag } from 'components/Proposal/tags'
import NotFound from 'views/NotFound'

interface NonProfit {
  name: string
  logoUrl: string
  teamId: number
}

const DEVELOPMENT_FUND_ID = 1

/** Known in advance, so its page shows at once, and also while the network is down. */
const DEVELOPMENT_FUND: NonProfit = {
  name: 'PlantSwap.finance Development Fund',
  logoUrl: 'https://plantswap.finance/logo.png',
  teamId: 2,
}

type Status = 'loading' | 'missing' | 'failed'

const fetchNonProfit = async (id: number): Promise<NonProfit> => {
  // Returns: submitter, name, donation address, logo url, team id, and two state flags
  const [[, name, , logoUrl, teamId]] = await multicall(plantswapFoundationNonProfitAbi, [
    { address: getFoundationNonProfitAddress(), name: 'getProposalDetail', params: [id] },
  ])
  return { name, logoUrl, teamId: Number(teamId) }
}

const Proposal: React.FC<{ id: number }> = ({ id }) => {
  const { t } = useTranslation()
  const { teams } = useTeams()
  const isDevelopmentFund = id === DEVELOPMENT_FUND_ID
  const [nonProfit, setNonProfit] = useState(isDevelopmentFund ? DEVELOPMENT_FUND : undefined)
  const [status, setStatus] = useState<Status>('loading')
  const team = nonProfit && teams[nonProfit.teamId]

  useEffect(() => {
    let cancelled = false
    fetchNonProfit(id)
      .then((result) => {
        if (!cancelled) setNonProfit(result)
      })
      .catch((error) => {
        console.error('Failed to load the foundation proposal', error)
        // The contract reverts for an id that was never submitted.
        if (!cancelled) setStatus(isError(error, 'CALL_EXCEPTION') ? 'missing' : 'failed')
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (!nonProfit && status === 'missing') return <NotFound />
  if (!nonProfit && status === 'loading') return <PageLoader />

  return (
    <Container py="40px">
      <Box mb="40px">
        <Button
          as={Link}
          to="/foundation"
          variant="text"
          startIcon={<ArrowBackIcon color="primary" width="24px" />}
          px="0"
        >
          {t('Back to Foundation Overview')}
        </Button>
      </Box>
      {nonProfit ? (
        <Layout>
          <Box mb="32px">
            <Flex alignItems="center" mb="8px">
              <ProposalTypeTag isCoreProposal={false} ml="8px" />
            </Flex>
            <Heading as="h1" scale="xl" mb="16px">
              <Image src={nonProfit.logoUrl} alt="" width={80} height={80} />
              {nonProfit.name}
            </Heading>
            {isDevelopmentFund && (
              <>
                <Heading>
                  🌲{t('The PlantSwap Development Fund will help plant trees and other environmental causes')}
                </Heading>
                <br />
                <Text>{t('45%🌲 will go to plant trees 🌲')}</Text>
                <Text>{t('45%🔥 will be burned to lower the total supply 🔥')}</Text>
                <Text>{t('10%💸 kept in treasury to cover operating expenses 💸')}</Text>
              </>
            )}
          </Box>
          {team && (
            <Box>
              <Text bold>{t('Team')}</Text>
              <Image src={`/images/teams/${team.images.md}`} alt="" width={60} height={60} />
              <Text>{team.name}</Text>
            </Box>
          )}
        </Layout>
      ) : (
        <Heading>{t('Something went wrong')}</Heading>
      )}
    </Container>
  )
}

const ProposalPage = () => {
  const { id: param = '' } = useParams<{ id: string }>()
  const id = Number(param)

  if (!Number.isSafeInteger(id) || id < 1) return <NotFound />

  // A key, so that one proposal never shows under the address of another.
  return <Proposal key={id} id={id} />
}

export default ProposalPage
