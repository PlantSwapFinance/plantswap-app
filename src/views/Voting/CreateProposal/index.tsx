import React, { FormEvent, useEffect, useState } from 'react'
import {
  AutoRenewIcon,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  Input,
  LinkExternal,
  Text,
  useModal,
} from '@plantswap/uikit'
import { useNavigate } from 'react-router-dom'
import isEmpty from 'lodash/isEmpty'
import { useInitialBlock } from 'state/block/hooks'
import { SnapshotCommand } from 'state/types'
import useToast from 'hooks/useToast'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getBscScanLink } from 'utils'
import truncateWalletAddress from 'utils/truncateWalletAddress'
import { signMessage } from 'utils/web3React'
import { useTranslation } from 'contexts/Localization'
import Container from 'components/Layout/Container'
import { DatePicker, TimePicker } from 'components/DatePicker'
import ConnectWalletButton from 'components/ConnectWalletButton'
import BreadcrumbLink from 'components/Proposal/BreadcrumbLink'
import { FormErrors, Label, SecondaryLabel } from 'components/Proposal/FormLabels'
import Layout from 'components/Proposal/Layout'
import MarkdownField from 'components/Proposal/MarkdownField'
import MarkdownPreview from 'components/Proposal/MarkdownPreview'
import TextListCard from 'components/Proposal/TextListCard'
import { makeTextItems } from 'components/Proposal/textItems'
import useProposalForm from 'components/Proposal/useProposalForm'
import { sendSnaphotData, Message, generateMetaData, generatePayloadData } from '../helpers'
import { MINIMUM_CHOICES, combineDateAndTime, getFormErrors } from './helpers'
import { FormState } from './types'
import { VOTE_THRESHOLD } from '../config'
import VoteDetailsModal from '../components/VoteDetailsModal'

const getInitialState = (): FormState => ({
  name: '',
  body: '',
  choices: makeTextItems(MINIMUM_CHOICES),
  startDate: null,
  startTime: null,
  endDate: null,
  endTime: null,
  snapshot: 0,
})

const CreateProposal = () => {
  const { state, setState, touched, updateValue, handleChange } = useProposalForm(getInitialState)
  const [isLoading, setIsLoading] = useState(false)
  const { t } = useTranslation()
  const { account, library } = useActiveWeb3React()
  const initialBlock = useInitialBlock()
  const navigate = useNavigate()
  const { toastSuccess, toastError } = useToast()
  const [onPresentVoteDetailsModal] = useModal(<VoteDetailsModal block={state.snapshot} />)
  const { name, body, choices, startDate, startTime, endDate, endTime, snapshot } = state
  const formErrors = getFormErrors(state, t)

  const handleSubmit = async (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault()

    try {
      setIsLoading(true)
      const proposal = JSON.stringify({
        ...generatePayloadData(),
        type: SnapshotCommand.PROPOSAL,
        payload: {
          name,
          body,
          snapshot,
          start: combineDateAndTime(startDate, startTime),
          end: combineDateAndTime(endDate, endTime),
          choices: choices
            .filter((choice) => choice.value)
            .map((choice) => {
              return choice.value
            }),
          metadata: generateMetaData(),
          type: 'single-choice',
        },
      })

      const sig = await signMessage(library, account, proposal)

      if (sig) {
        const msg: Message = { address: account, msg: proposal, sig }

        // Save proposal to snapshot
        const data = await sendSnaphotData(msg)

        // Redirect user to newly created proposal page
        navigate(`/voting/proposal/${data.ipfsHash}`)

        toastSuccess(t('Proposal created!'))
      } else {
        toastError(t('Error'), t('Unable to sign payload'))
      }
    } catch (error) {
      // Wallets reject with an error, some with a plain object.
      const { message, error: reason } = error as { message?: string; error?: string }
      toastError(t('Error'), message || reason)
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (initialBlock > 0) {
      setState((prevState) => ({
        ...prevState,
        snapshot: initialBlock,
      }))
    }
  }, [initialBlock, setState])

  return (
    <Container py="40px">
      <Box mb="48px">
        <Breadcrumbs>
          <BreadcrumbLink to="/">{t('Home')}</BreadcrumbLink>
          <BreadcrumbLink to="/voting">{t('Voting')}</BreadcrumbLink>
          <Text>{t('Make a Proposal')}</Text>
        </Breadcrumbs>
      </Box>
      <form onSubmit={handleSubmit}>
        <Layout>
          <Box>
            <Box mb="24px">
              <Label htmlFor="name">{t('Title')}</Label>
              <Input id="name" name="name" value={name} scale="lg" onChange={handleChange} required />
              <FormErrors errors={formErrors.name} isTouched={touched.name} />
            </Box>
            <Box mb="24px">
              <Label htmlFor="body">{t('Content')}</Label>
              <Text color="textSubtle" mb="8px">
                {t('Tip: write in Markdown!')}
              </Text>
              <MarkdownField id="body" value={body} onTextChange={(value) => updateValue('body', value)} />
              <FormErrors errors={formErrors.body} isTouched={touched.body} />
            </Box>
            {body && <MarkdownPreview>{body}</MarkdownPreview>}
            <TextListCard
              title={t('Choices')}
              items={choices}
              onChange={(items) => updateValue('choices', items)}
              minimum={MINIMUM_CHOICES}
              placeholder={t('Input choice text')}
              addLabel={t('Add Choice')}
            />
            <FormErrors errors={formErrors.choices} isTouched={touched.choices} />
          </Box>
          <Box>
            <Card>
              <CardHeader>
                <Heading as="h3" scale="md">
                  {t('Actions')}
                </Heading>
              </CardHeader>
              <CardBody>
                <Box mb="24px">
                  <SecondaryLabel>{t('Start Date')}</SecondaryLabel>
                  <DatePicker
                    name="startDate"
                    onChange={(value: Date | null) => updateValue('startDate', value)}
                    selected={startDate}
                    placeholderText="YYYY/MM/DD"
                  />
                  <FormErrors errors={formErrors.startDate} isTouched={touched.startDate} />
                </Box>
                <Box mb="24px">
                  <SecondaryLabel>{t('Start Time')}</SecondaryLabel>
                  <TimePicker
                    name="startTime"
                    onChange={(value: Date | null) => updateValue('startTime', value)}
                    selected={startTime}
                    placeholderText="00:00"
                  />
                  <FormErrors errors={formErrors.startTime} isTouched={touched.startTime} />
                </Box>
                <Box mb="24px">
                  <SecondaryLabel>{t('End Date')}</SecondaryLabel>
                  <DatePicker
                    name="endDate"
                    onChange={(value: Date | null) => updateValue('endDate', value)}
                    selected={endDate}
                    placeholderText="YYYY/MM/DD"
                  />
                  <FormErrors errors={formErrors.endDate} isTouched={touched.endDate} />
                </Box>
                <Box mb="24px">
                  <SecondaryLabel>{t('End Time')}</SecondaryLabel>
                  <TimePicker
                    name="endTime"
                    onChange={(value: Date | null) => updateValue('endTime', value)}
                    selected={endTime}
                    placeholderText="00:00"
                  />
                  <FormErrors errors={formErrors.endTime} isTouched={touched.endTime} />
                </Box>
                {account && (
                  <Flex alignItems="center" mb="8px">
                    <Text color="textSubtle" mr="16px">
                      {t('Creator')}
                    </Text>
                    <LinkExternal href={getBscScanLink(account, 'address')}>
                      {truncateWalletAddress(account)}
                    </LinkExternal>
                  </Flex>
                )}
                <Flex alignItems="center" mb="16px">
                  <Text color="textSubtle" mr="16px">
                    {t('Snapshot')}
                  </Text>
                  <LinkExternal href={getBscScanLink(snapshot, 'block')}>{snapshot}</LinkExternal>
                </Flex>
                {account ? (
                  <>
                    <Button
                      type="submit"
                      width="100%"
                      isLoading={isLoading}
                      endIcon={isLoading ? <AutoRenewIcon spin color="currentColor" /> : null}
                      disabled={!isEmpty(formErrors)}
                      mb="16px"
                    >
                      {t('Publish')}
                    </Button>
                    <Text color="failure" as="p" mb="4px">
                      {t('You need at least %count% voting power to publish a proposal.', {
                        count: VOTE_THRESHOLD,
                      })}{' '}
                    </Text>
                    <Button scale="sm" type="button" variant="text" onClick={onPresentVoteDetailsModal} p={0}>
                      {t('Check voting power')}
                    </Button>
                  </>
                ) : (
                  <ConnectWalletButton width="100%" type="button" />
                )}
              </CardBody>
            </Card>
          </Box>
        </Layout>
      </form>
    </Container>
  )
}

export default CreateProposal
