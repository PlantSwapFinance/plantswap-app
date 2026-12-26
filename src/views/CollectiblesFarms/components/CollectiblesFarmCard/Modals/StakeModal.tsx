import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { AutoRenewIcon, Button, Link, Modal, ModalBody, Skeleton, Text } from '@plantswap/uikit'
import Nfts from 'config/constants/nfts'
import { useTranslation } from 'contexts/Localization'
import useWalletTransaction from 'components/PoolList/useWalletTransaction'
import { usePlantswapGardeners } from 'hooks/useContract'
import useTheme from 'hooks/useTheme'
import useToast from 'hooks/useToast'
import { useGetCollectibles } from 'state/hooks'
import { CollectiblesFarm } from 'state/types'
import { getAddress } from 'utils/addressHelpers'
import collectiblesFarmsBagsApi from 'utils/calls/collectiblesFarmsBags'
import collectiblesFarmsLogsApi from 'utils/calls/collectiblesFarmsLogs'
import useActiveWeb3React from '../../../../../hooks/useActiveWeb3React'
import { StakedNft, acceptsVariant, getStakedNfts } from '../../../helpers'
import useStakeCollectiblesFarm from '../../../hooks/useStakeCollectiblesFarm'
import useUnstakeCollectiblesFarm from '../../../hooks/useUnstakeCollectiblesFarm'
import SelectionCard from 'components/SelectionCard'

const StyledLink = styled(Link)`
  width: 100%;
`

interface NftListProps {
  /** With the name each one is shown under. */
  nfts: (StakedNft & { name: string; image: string })[]
  isLoading: boolean
  selected?: StakedNft
  onSelect: (nft: StakedNft) => void
  disabled: boolean
}

const NftList: React.FC<NftListProps> = ({ nfts, isLoading, selected, onSelect, disabled }) => (
  <div style={{ marginBottom: 12, paddingLeft: 6 }}>
    {isLoading ? (
      <Skeleton height="80px" mb="16px" />
    ) : (
      nfts.map(({ tokenId, variationId, name, image }) => (
        <SelectionCard
          isCompact
          key={tokenId}
          name="collectiblesFarmStaking"
          value={tokenId}
          image={`/images/nfts/${image}`}
          isChecked={tokenId === selected?.tokenId}
          onChange={() => onSelect({ tokenId, variationId })}
          disabled={disabled}
        >
          <Text bold>{name}</Text>
        </SelectionCard>
      ))
    )}
  </div>
)

interface ModalProps {
  collectiblesFarm: CollectiblesFarm
  onDismiss?: () => void
}

const StakeNft: React.FC<ModalProps> = ({ collectiblesFarm, onDismiss }) => {
  const { cfId, collectiblesFarmingPoolContract } = collectiblesFarm
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const { isLoading, nftsInWallet, tokenIds } = useGetCollectibles()
  const { onStake } = useStakeCollectiblesFarm(cfId)
  const plantswapGardenersContract = usePlantswapGardeners()
  const approval = useWalletTransaction()
  const deposit = useWalletTransaction()
  const [selected, setSelected] = useState<StakedNft>()
  const [approvedTokenId, setApprovedTokenId] = useState<number>()
  // An approval is for one token, so choosing another one asks for it again.
  const isApproved = selected !== undefined && selected.tokenId === approvedTokenId
  const isBusy = approval.isPending || deposit.isPending

  // The site's own record of who stakes what. The contract does not depend on it.
  const getRecord = () => ({
    cfId: cfId.toString(),
    address: account,
    tokenId: selected.tokenId.toString(),
    variationId: selected.variationId.toString(),
    isApproving: true,
    approveDate: new Date(),
  })

  const handleApprove = async () => {
    const { tokenId } = selected
    collectiblesFarmsBagsApi.createCollectiblesFarmsBags(getRecord()).catch(console.error)
    collectiblesFarmsLogsApi
      .readCollectiblesFarmsLogByAddress(account)
      .then((logs) => logs.length === 0 && collectiblesFarmsLogsApi.createCollectiblesFarmsLogs(getRecord()))
      .catch(console.error)

    const isMined = await approval.send(async () => {
      const tx = await plantswapGardenersContract.approve(getAddress(collectiblesFarmingPoolContract), tokenId)
      await tx.wait()
    })
    if (isMined) setApprovedTokenId(tokenId)
  }

  const handleStake = async () => {
    if (!(await deposit.send(() => onStake(selected.tokenId)))) return
    toastSuccess(`${t('Staked')}!`, t('Your %symbol% have been staked in the collectibles farm!', { symbol: 'Nft' }))
    collectiblesFarmsBagsApi.createCollectiblesFarmsBags(getRecord()).catch(console.error)
    onDismiss()
  }

  return (
    <>
      <Text as="p" color="textSubtle">
        {t('Choose collectibles (NFT) in your wallet, that is accepted in this collectibles farm.')}
      </Text>
      <NftList
        nfts={nftsInWallet
          .filter(({ variationId }) => acceptsVariant(collectiblesFarm, variationId))
          .map(({ identifier, variationId, name, images }) => ({
            tokenId: Number(tokenIds[identifier][0]),
            variationId,
            name,
            image: images.md,
          }))}
        isLoading={isLoading}
        selected={selected}
        onSelect={setSelected}
        disabled={isBusy}
      />
      <Text as="p" color="textSubtle" mb="16px">
        {t(
          "The collectible you've chosen will be locked in a smart contract while it will generate PLANT token for you. Don't worry - you'll be able to get it back at any time.",
        )}
      </Text>
      <Button
        isLoading={approval.isPending}
        disabled={!selected || isApproved || isBusy}
        onClick={handleApprove}
        endIcon={approval.isPending ? <AutoRenewIcon spin color="currentColor" /> : undefined}
        id="approveStarterCollectible"
      >
        {t('Enable')}
      </Button>
      <Button
        isLoading={deposit.isPending}
        endIcon={deposit.isPending ? <AutoRenewIcon spin color="currentColor" /> : null}
        onClick={handleStake}
        disabled={!isApproved || isBusy}
        mt="24px"
      >
        {deposit.isPending ? t('Confirming') : t('Confirm')}
      </Button>
      <StyledLink external href="/collectibles">
        <Button width="100%" mt="8px" variant="secondary">
          {t('Get more collectibles')}
        </Button>
      </StyledLink>
    </>
  )
}

const UnstakeNft: React.FC<ModalProps> = ({ collectiblesFarm, onDismiss }) => {
  const { cfId, stakingRewardToken } = collectiblesFarm
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const { onUnstake } = useUnstakeCollectiblesFarm(cfId)
  const { send, isPending } = useWalletTransaction()
  const [selected, setSelected] = useState<StakedNft>()
  const [stakedNfts, setStakedNfts] = useState<StakedNft[]>()

  useEffect(() => {
    let isCurrent = true
    collectiblesFarmsBagsApi
      .readCollectiblesFarmsBagByAddress(account)
      .then((records) => isCurrent && setStakedNfts(getStakedNfts(records, cfId)))
      .catch((error) => {
        console.error(error)
        if (isCurrent) setStakedNfts([])
      })
    return () => {
      isCurrent = false
    }
  }, [account, cfId])

  const nfts = (stakedNfts ?? []).flatMap((staked) => {
    const nft = Nfts.find(({ variationId }) => variationId === staked.variationId)
    return nft ? [{ ...staked, name: `${nft.name} #${staked.tokenId}`, image: nft.images.md }] : []
  })

  const handleUnstake = async () => {
    const { tokenId } = selected
    if (!(await send(() => onUnstake(tokenId)))) return
    toastSuccess(
      `${t('Unstaked')}!`,
      t('Your %symbol% earnings have also been harvested to your wallet!', { symbol: stakingRewardToken.symbol }),
    )
    // Approving and staking each left a record. One that stays would offer the collectible here again.
    collectiblesFarmsBagsApi
      .readCollectiblesFarmsBagByTokenId(tokenId)
      .then((bags) =>
        Promise.all(
          bags
            .filter(({ data }) => Number(data.cfId) === cfId)
            .map(({ id }) => collectiblesFarmsBagsApi.deleteCollectiblesFarmsBags(id)),
        ),
      )
      .catch(console.error)
    onDismiss()
  }

  return (
    <>
      <Text as="p" color="textSubtle">
        {t('Choose collectibles (NFT) to unstake.')}
      </Text>
      <NftList nfts={nfts} isLoading={!stakedNfts} selected={selected} onSelect={setSelected} disabled={isPending} />
      <Button
        isLoading={isPending}
        endIcon={isPending ? <AutoRenewIcon spin color="currentColor" /> : null}
        onClick={handleUnstake}
        disabled={!selected || isPending}
        mt="24px"
      >
        {isPending ? t('Confirming') : t('Confirm')}
      </Button>
    </>
  )
}

const StakeModal: React.FC<ModalProps & { isRemovingStake?: boolean }> = ({ isRemovingStake = false, ...props }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()

  return (
    <Modal
      title={isRemovingStake ? t('Unstake your collectibles') : t('Stake Nft in Collectibles Farm')}
      onDismiss={props.onDismiss}
      headerBackground={theme.colors.gradients.newTrees}
    >
      <ModalBody>{isRemovingStake ? <UnstakeNft {...props} /> : <StakeNft {...props} />}</ModalBody>
    </Modal>
  )
}

export default StakeModal
