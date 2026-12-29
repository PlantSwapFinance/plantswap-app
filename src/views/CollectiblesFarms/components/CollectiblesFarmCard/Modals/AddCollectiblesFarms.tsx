import React, { ChangeEvent, useState } from 'react'
import { ContextApi } from 'contexts/Localization/types'
import styled from 'styled-components'
import {
  Modal,
  Text,
  Button,
  AutoRenewIcon,
  Link,
  ModalBody,
  Box,
  Input,
  Checkbox,
  Flex,
  PencilConfigIcon,
} from '@plantswap/uikit'
import { MASTERGARDENERDEVADDRESS } from 'config'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import useToast from 'hooks/useToast'
import useWalletTransaction from 'components/PoolList/useWalletTransaction'
import useAddByAdminCollectiblesFarms from '../../../hooks/useAddByAdminCollectiblesFarms'
import useAddByUserCollectiblesFarms from '../../../hooks/useAddByUserCollectiblesFarms'

interface AddCollectiblesFarmsModalProps {
  account: string
  onDismiss?: () => void
}

export interface FormState {
  nftAddress: string
  variantIdStart: number
  variantIdEnd: number
  isUserRestricted: boolean
  rewardExtraToken: string
  rewardExtraCut: number
  pid: number
}

const StyledLink = styled(Link)`
  width: 100%;
`

const BaseLabel = styled.label`
  color: ${({ theme }) => theme.colors.text};
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
`

const Label = styled(BaseLabel)`
  font-size: 20px;
`

const FormErrors: React.FC<{ errors: string[] }> = ({ errors }) => (
  <Box mt="8px">
    {errors.map((error) => (
      <Text key={error} color="failure" mb="4px">
        {error}
      </Text>
    ))}
  </Box>
)

const getFormErrors = (formData: FormState, t: ContextApi['t']) => {
  const { nftAddress, variantIdStart, variantIdEnd, pid } = formData
  const errors: { [key: string]: string[] } = {}

  if (!nftAddress) {
    errors.nftAddress = [t('%field% is required', { field: 'Nft Contract Address' })]
  }

  if (!variantIdStart) {
    errors.variantIdStart = [t('%field% is required', { field: 'Token Variant Id Start' })]
  }

  if (!variantIdEnd) {
    errors.variantIdEnd = [t('%field% is required', { field: 'Token Variant Id End' })]
  }

  if (!pid) {
    errors.pid = [t('%field% is required', { field: 'Master Gardener Pid' })]
  }

  return errors
}

const AddCollectiblesFarmsModal: React.FC<AddCollectiblesFarmsModalProps> = ({ account, onDismiss }) => {
  const { t } = useTranslation()
  const isAdmin = account === MASTERGARDENERDEVADDRESS
  const creation = useWalletTransaction()
  const [isCreated, setIsCreated] = useState(false)
  const [fieldsState, setFieldsState] = useState<{ [key: string]: boolean }>({})
  const [state, setState] = useState<FormState>({
    nftAddress: '',
    variantIdStart: 0,
    variantIdEnd: 0,
    isUserRestricted: false,
    rewardExtraToken: '',
    rewardExtraCut: 150,
    pid: 0,
  })
  const { nftAddress, variantIdStart, variantIdEnd, isUserRestricted, rewardExtraToken, rewardExtraCut, pid } = state
  const formErrors = getFormErrors(state, t)
  const { theme } = useTheme()
  const { toastSuccess } = useToast()

  const { onAddByAdmin } = useAddByAdminCollectiblesFarms(
    nftAddress,
    rewardExtraToken,
    rewardExtraCut,
    variantIdStart,
    variantIdEnd,
    isUserRestricted,
  )
  const { onAddByUser } = useAddByUserCollectiblesFarms(
    nftAddress,
    rewardExtraToken,
    variantIdStart,
    variantIdEnd,
    isUserRestricted,
  )

  const handleCreate = async () => {
    if (await creation.send(isAdmin ? onAddByAdmin : onAddByUser)) {
      toastSuccess(
        t('Collectibles Farm Created'),
        t('The collectibles farm has been created, you now need to initialize it!'),
      )
      setIsCreated(true)
    }
  }

  // Not connected to the contract yet, as the notice in the modal says.
  const handleInitialize = () => {
    toastSuccess(`${t('Finish')}!`, t('Your collectibles farm has been initialize!'))
    onDismiss()
  }

  const updateValue = (key: string, value: string | number | boolean) => {
    setState((prevState) => ({
      ...prevState,
      [key]: value,
    }))

    // Keep track of what fields the user has attempted to edit
    setFieldsState((prevFieldsState) => ({
      ...prevFieldsState,
      [key]: true,
    }))
  }

  const handleChange = (evt: ChangeEvent<HTMLInputElement>) => {
    const { name: inputName, value } = evt.currentTarget
    updateValue(inputName, value)
  }

  return (
    <Modal
      title={t('Create a new Collectibles Farm')}
      onDismiss={onDismiss}
      headerBackground={theme.colors.gradients.newTrees}
    >
      <ModalBody>
        <>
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
          {isAdmin ? (
            <Text color="warning">{t('Admin Mode')}</Text>
          ) : (
            <>
              <Text color="warning">
                {t('Anyone can create a collectibles farms for any token from a ERC721 Nft contract address.')}
              </Text>
              <Text color="warning">
                {t(
                  'To use the variant Id, it need to be a Nft address that is configurated in our PlantswapNftAgent contract.',
                )}
              </Text>
              <Text color="warning">
                {t(
                  'You will also need to select a reward token and give a initial amount of those token to initialize the farm.',
                )}
              </Text>
              <Text color="warning">
                {t('This reward token (aka extraRewardToken) cannot be changed and must be ERC-20 compatible.')}
              </Text>
              <br />
              <Text color="warning">
                {t(
                  'Once your collectibles farm is created and initialized, you can interact with the smart contract directly or contact us to add it to the website.',
                )}
              </Text>
              <Text color="warning">
                {t('We will add functionality to find and display community added farms in the near future.')}
              </Text>
            </>
          )}
          <Box mb="24px">
            <Label htmlFor="nftAddress">{t('Nft Contract Address')}</Label>
            <Input id="nftAddress" name="nftAddress" value={nftAddress} scale="lg" onChange={handleChange} required />
            {formErrors.nftAddress && fieldsState.nftAddress && <FormErrors errors={formErrors.nftAddress} />}
          </Box>

          <Box>
            <Label htmlFor="variantIdStart">{t('Token variant Id Start')}</Label>
            <Input
              id="variantIdStart"
              name="variantIdStart"
              value={variantIdStart}
              scale="lg"
              onChange={handleChange}
              required
            />
            {formErrors.variantIdStart && fieldsState.variantIdStart && (
              <FormErrors errors={formErrors.variantIdStart} />
            )}
          </Box>
          <Box>
            <Label htmlFor="variantIdEnd">{t('Token variant Id End')}</Label>
            <Text as="p" color="textSubtle">
              {t('(Leave blank to allow any token from that address')}
            </Text>
            <Input
              id="variantIdEnd"
              name="variantIdEnd"
              value={variantIdEnd}
              scale="lg"
              onChange={handleChange}
              required
            />
            {formErrors.variantIdEnd && fieldsState.variantIdEnd && <FormErrors errors={formErrors.variantIdEnd} />}
          </Box>

          <Box mb="24px">
            <Label htmlFor="rewardExtraToken">{t('Reward Token')}</Label>
            {isAdmin && (
              <Text as="p" color="textSubtle">
                {t('(If their is a other reward than PLANT token. Can be left blank as Admin')}
              </Text>
            )}
            <Input
              id="rewardExtraToken"
              name="rewardExtraToken"
              value={rewardExtraToken}
              scale="lg"
              onChange={handleChange}
              required
            />
            {formErrors.rewardExtraToken && fieldsState.rewardExtraToken && (
              <FormErrors errors={formErrors.rewardExtraToken} />
            )}
          </Box>

          <Box>
            <Label htmlFor="isUserRestricted">{t('Restrict this collectibles farm to user with active profile')}</Label>
            <Checkbox
              id="isUserRestricted"
              name="isUserRestricted"
              checked={isUserRestricted}
              onChange={(event: ChangeEvent<HTMLInputElement>) => updateValue('isUserRestricted', event.target.checked)}
            />
          </Box>

          {isAdmin && (
            <Box>
              <Label htmlFor="rewardExtraCut">{t('Cut on Extra Reward Token (base 1000, 15% = 150)')}</Label>
              <Input
                id="rewardExtraCut"
                name="rewardExtraCut"
                value={rewardExtraCut}
                scale="lg"
                onChange={handleChange}
                required
              />
              {formErrors.rewardExtraCut && fieldsState.rewardExtraCut && (
                <FormErrors errors={formErrors.rewardExtraCut} />
              )}
            </Box>
          )}
          {!isAdmin && <Text color="warning">{t('Contract creation cost: 25 PLANT')}</Text>}
          <Button
            isLoading={creation.isPending}
            disabled={isCreated || creation.isPending}
            onClick={handleCreate}
            endIcon={creation.isPending ? <AutoRenewIcon spin color="currentColor" /> : undefined}
            mt="12px"
            p="12px"
            id={isAdmin ? 'createByAdmin' : 'createByUser'}
          >
            {t('Create a collectibles farm')}
          </Button>
          <Text as="p" color="textSubtle" mb="16px">
            {isAdmin
              ? t(
                  'Once the farm is created, you will need to add a pool in the Master Gardener contract so this farm can stake their LP and receive a PLANT reward.',
                )
              : t(
                  'Once the farm is created, you will need to provide the initial extra token reward to initialize the collectibles farm and allow deposit to start.',
                )}
          </Text>
          {isAdmin && (
            <Box mb="24px">
              <Label htmlFor="pid">{t('Master Gardener Pid')}</Label>
              <Input id="pid" name="pid" value={pid} scale="lg" onChange={handleChange} required />
              {formErrors.pid && fieldsState.pid && <FormErrors errors={formErrors.pid} />}
            </Box>
          )}
          <Button onClick={handleInitialize} disabled={!isCreated || (isAdmin && pid < 10)} mt="24px" p="12px">
            {t('Initialize the collectibles farm')}
          </Button>
          <StyledLink external href="/collectibles">
            <Button width="100%" mt="8px" variant="secondary">
              {t('Get more collectibles')}
            </Button>
          </StyledLink>
        </>
      </ModalBody>
    </Modal>
  )
}

export default AddCollectiblesFarmsModal
