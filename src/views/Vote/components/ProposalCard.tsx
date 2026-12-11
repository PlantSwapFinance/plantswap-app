import React from 'react'
import { Box, Button, Card, CardBody, Flex, Heading, Progress, Text } from '@plantswap/uikit'
import { format, toDate } from 'date-fns'
import styled from 'styled-components'
import { useTranslation } from 'contexts/Localization'
import { ProposalState } from 'state/types'
import { getSnapshotProposalUrl, SnapshotProposal } from '../snapshot'

const formatDate = (timestamp: number) => format(toDate(timestamp * 1000), 'MMM do, yyyy HH:mm')

const formatScore = (score: number) => score.toLocaleString(undefined, { maximumFractionDigits: 2 })

// Plain-text preview of the markdown body, so the card stays short.
const getExcerpt = (body: string, maxLength = 220) => {
  const text = body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text
}

// Local badge: the uikit Tag currently drops its variant prop and renders without a background.
const StateBadge = styled.span<{ state: ProposalState }>`
  background-color: ${({ theme, state }) => {
    if (state === ProposalState.ACTIVE) return theme.colors.success
    if (state === ProposalState.PENDING) return theme.colors.warning
    return theme.colors.textDisabled
  }};
  border-radius: 16px;
  color: #ffffff;
  font-size: 14px;
  line-height: 1.5;
  padding: 2px 10px;
  white-space: nowrap;
`

const ProposalCard: React.FC<{ proposal: SnapshotProposal }> = ({ proposal }) => {
  const { t } = useTranslation()
  const { id, title, body, state, start, end, choices, scores, scores_total: total, votes } = proposal
  const isActive = state === ProposalState.ACTIVE
  const excerpt = getExcerpt(body)

  let stateLabel = t('Vote Now')
  if (state === ProposalState.CLOSED) stateLabel = t('Closed')
  if (state === ProposalState.PENDING) stateLabel = t('Soon')

  let timeframe = t('Ends %date%', { date: formatDate(end) })
  if (state === ProposalState.CLOSED) timeframe = t('Ended %date%', { date: formatDate(end) })
  if (state === ProposalState.PENDING) timeframe = t('Starts %date%', { date: formatDate(start) })

  return (
    <Card mb="24px">
      <CardBody>
        <Flex alignItems="center" flexWrap="wrap" mb="8px">
          <StateBadge state={state}>{stateLabel}</StateBadge>
          <Text color="textSubtle" fontSize="14px" ml="8px">
            {timeframe}
          </Text>
        </Flex>
        <Heading as="h3" scale="md" mb="8px">
          {title}
        </Heading>
        {excerpt && (
          <Text color="textSubtle" mb="16px">
            {excerpt}
          </Text>
        )}
        {state !== ProposalState.PENDING &&
          choices.map((choice, index) => {
            const score = scores[index] ?? 0
            const percent = total > 0 ? (score / total) * 100 : 0
            return (
              <Box key={choice} mb="12px">
                <Flex justifyContent="space-between" mb="4px">
                  <Text bold>{choice}</Text>
                  <Text>{percent.toFixed(2)}%</Text>
                </Flex>
                <Progress primaryStep={percent} scale="sm" />
                <Text color="textSubtle" fontSize="12px" mt="4px">
                  {t('%total% PLANT', { total: formatScore(score) })}
                </Text>
              </Box>
            )
          })}
        <Flex alignItems="center" justifyContent="space-between" flexWrap="wrap" mt="16px">
          <Text color="textSubtle" fontSize="14px" mr="16px">
            {t('%count% votes', { count: votes })}
          </Text>
          <Button
            as="a"
            href={getSnapshotProposalUrl(id)}
            target="_blank"
            rel="noopener noreferrer"
            scale="sm"
            variant={isActive ? 'primary' : 'secondary'}
          >
            {isActive ? t('Vote on Snapshot') : t('View on Snapshot')}
          </Button>
        </Flex>
      </CardBody>
    </Card>
  )
}

export default ProposalCard
