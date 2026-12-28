import React, { FormEvent, lazy, useState } from 'react'
import styled from 'styled-components'
import {
  AutoRenewIcon,
  Box,
  Breadcrumbs,
  Button,
  Card,
  PencilConfigIcon,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  LinkExternal,
  Input,
  Text,
} from '@plantswap/uikit'
import isEmpty from 'lodash/isEmpty'
import { useTranslation } from 'contexts/Localization'
import { getBscScanLink } from 'utils'
import { DEFAULT_GAS_LIMIT } from 'config'
import { getTxErrorToast } from 'utils/txError'
import truncateWalletAddress from 'utils/truncateWalletAddress'
import Container from 'components/Layout/Container'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useFoundationNonProfit } from 'hooks/useContract'
import useToast from 'hooks/useToast'
import BannerCard from 'components/BannerCard'
import BreadcrumbLink from 'components/Proposal/BreadcrumbLink'
import { FormErrors, Label } from 'components/Proposal/FormLabels'
import Layout from 'components/Proposal/Layout'
import MarkdownField from 'components/Proposal/MarkdownField'
import MarkdownPreview from 'components/Proposal/MarkdownPreview'
import TextListCard from 'components/Proposal/TextListCard'
import { makeTextItems } from 'components/Proposal/textItems'
import useProposalForm from 'components/Proposal/useProposalForm'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { FormState } from './types'
import { MINIMUM_ADDRESSES, MINIMUM_TEAM_MEMBERS, getFormErrors } from './helpers'

const TeamSelection = lazy(() => import('./TeamSelection'))

const Notice = styled(BannerCard)`
  z-index: 1;
  position: absolute;
  top: 0px;
`

const getInitialState = (): FormState => ({
  name: '',
  body: '',
  donationAddress: '',
  teamId: 1,
  logoUrl: 'https://',
  organisationTeam: makeTextItems(MINIMUM_TEAM_MEMBERS),
  websiteAndSocialList: makeTextItems(MINIMUM_ADDRESSES),
})

const gasOptions = {
  gasLimit: DEFAULT_GAS_LIMIT,
}

const CreateProposal = () => {
  const { state, touched, updateValue, handleChange } = useProposalForm(getInitialState)
  const [isLoading, setIsLoading] = useState(false)

  const { t } = useTranslation()
  const { toastSuccess, toastError } = useToast()
  const { account } = useActiveWeb3React()

  const { name, body, donationAddress, logoUrl, teamId, organisationTeam, websiteAndSocialList } = state
  const formErrors = getFormErrors(state, t)
  const foundationNonProfitContract = useFoundationNonProfit()

  const handleSubmit = async (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault()

    try {
      setIsLoading(true)

      const tx = await foundationNonProfitContract.submitProposal(name, donationAddress, logoUrl, teamId, gasOptions)
      await tx.wait()
      toastSuccess(t('Proposal created!'))
    } catch (error) {
      const { title, description } = getTxErrorToast(error)
      toastError(t(title), t(description))
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Container py="40px">
        <Notice>
          <CardBody p={['16px', null, null, '24px']}>
            <Flex alignItems="center" justifyContent="center" flexDirection={['column', null, null, 'row']}>
              <Flex>
                <PencilConfigIcon width={80} height={80} />
              </Flex>
              <Flex flex="1" width={['100%', null, 'auto']}>
                <Text>
                  {t(
                    'This section is in progress, the smart contract and user interface are finished, we now need to finish the connection in-between the website and the contract.',
                  )}
                  <br />
                  {t('Follow us on social media to stay updated!')}
                </Text>
              </Flex>
            </Flex>
          </CardBody>
        </Notice>
        <Box mb="48px" padding="24px">
          <Breadcrumbs>
            <BreadcrumbLink to="/">{t('Home')}</BreadcrumbLink>
            <BreadcrumbLink to="/foundation">{t('Foundation')}</BreadcrumbLink>
            <Text>{t('Make a Proposal')}</Text>
          </Breadcrumbs>
        </Box>
        <form onSubmit={handleSubmit}>
          <Layout>
            <Box>
              <Box mb="24px">
                <Label htmlFor="name">{t('Name of the ecological non-profit')}</Label>
                <Input id="name" name="name" value={name} scale="lg" onChange={handleChange} required />
                <FormErrors errors={formErrors.name} isTouched={touched.name} />
              </Box>
              <Box mb="24px">
                <Label htmlFor="body">
                  {t('Description of the organization, their goal the use of the donations, and more')}
                </Label>
                <Text color="textSubtle" mb="8px">
                  {t('Tip: write in Markdown!')}
                </Text>
                <MarkdownField id="body" value={body} onTextChange={(value) => updateValue('body', value)} />
                <FormErrors errors={formErrors.body} isTouched={touched.body} />
              </Box>
              <Box mb="24px">
                <Label htmlFor="donationAddress">{t('Donation address')}</Label>
                <Text color="textSubtle" mb="8px">
                  {t('Tip: wallet address compatible with Binance Smart Chain BEP-20 token')}
                </Text>
                <Input
                  id="donationAddress"
                  name="donationAddress"
                  value={donationAddress}
                  scale="lg"
                  onChange={handleChange}
                  required
                />
                <FormErrors errors={formErrors.donationAddress} isTouched={touched.donationAddress} />
              </Box>
              <Box mb="24px">
                <Label htmlFor="logoUrl">{t('Organisation logo url')}</Label>
                <Text color="textSubtle" mb="8px">
                  {t('Tip: transparent background .png logo')}
                </Text>
                <Input id="logoUrl" name="logoUrl" value={logoUrl} scale="lg" onChange={handleChange} required />
                <FormErrors errors={formErrors.logoUrl} isTouched={touched.logoUrl} />
              </Box>
              <Box mb="24px">
                <TextListCard
                  title={t('Organisation team')}
                  items={organisationTeam}
                  onChange={(items) => updateValue('organisationTeam', items)}
                  minimum={MINIMUM_TEAM_MEMBERS}
                  placeholder={t('Input team members')}
                  addLabel={t('Add team members')}
                />
                <FormErrors errors={formErrors.organisationTeam} isTouched={touched.organisationTeam} />
              </Box>
              {body && <MarkdownPreview>{body}</MarkdownPreview>}
            </Box>
            <Box mb="24px">
              <TeamSelection currentTeamId={teamId} onChange={(value) => updateValue('teamId', value)} />
              <TextListCard
                title={t('Website and social medial')}
                description={t('This information will be used to confirm the validity of this proposal')}
                items={websiteAndSocialList}
                onChange={(items) => updateValue('websiteAndSocialList', items)}
                minimum={MINIMUM_ADDRESSES}
                placeholder={t('Label / Website or Social media username')}
                addLabel={t('Add Address')}
              >
                <Text small>{t('Add these prefixes to label each input')}</Text>
                <Text small>{t('website/https://example.com')}</Text>
                <Text small mb="16px">
                  {t('twitter/@plantswapdefi')}
                </Text>
              </TextListCard>
              <FormErrors errors={formErrors.websiteAndSocialList} isTouched={touched.websiteAndSocialList} />
            </Box>
            {account && (
              <Flex alignItems="center" mb="8px">
                <Text color="textSubtle" mr="16px">
                  {t('Creator')}
                </Text>
                <LinkExternal href={getBscScanLink(account, 'address')}>{truncateWalletAddress(account)}</LinkExternal>
              </Flex>
            )}
            <Box>
              <Card>
                <CardHeader>
                  <Heading as="h3" scale="md">
                    {t('Actions')}
                  </Heading>
                </CardHeader>
                <CardBody>
                  {account ? (
                    <Button
                      type="submit"
                      width="100%"
                      isLoading={isLoading}
                      endIcon={isLoading ? <AutoRenewIcon spin color="currentColor" /> : null}
                      disabled={!isEmpty(formErrors)}
                      mb="16px"
                    >
                      {t('Submit')}
                    </Button>
                  ) : (
                    <ConnectWalletButton width="100%" type="button" />
                  )}
                </CardBody>
              </Card>
            </Box>
          </Layout>
        </form>
      </Container>
    </>
  )
}

export default CreateProposal
