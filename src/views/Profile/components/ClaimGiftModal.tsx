import React, { useCallback, useEffect, useState } from 'react'
import BigNumber from 'bignumber.js'
import {
  AutoRenewIcon,
  Box,
  Button,
  Card,
  CardBody,
  Grid,
  Image,
  InjectedModalProps,
  Modal,
  Skeleton,
  Text,
} from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import nfts from 'config/constants/nfts'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useApproveConfirmTransaction from 'hooks/useApproveConfirmTransaction'
import { usePlant, usePointsRewardSchoolNftContract } from 'hooks/useContract'
import useHasPlantBalance from 'hooks/useHasPlantBalance'
import useToast from 'hooks/useToast'
import { getPointsRewardSchoolNftAddress } from 'utils/addressHelpers'
import { BIG_ZERO } from 'utils/bigNumber'
import { getPointsRewardSchoolNftContract, hasSufficientAllowance } from 'utils/contractHelpers'
import { getFullDisplayBalance } from 'utils/formatBalance'

interface ClaimGiftProps extends InjectedModalProps {
  onSuccess: () => void
}

/** Enough for the most expensive reward, so one approval covers all of them. */
const APPROVED_AMOUNT = new BigNumber('1250000000000000000')

export const useCanClaim = () => {
  const [canClaim, setCanClaim] = useState(false)
  const [refresh, setRefresh] = useState(1)
  const { account } = useActiveWeb3React()

  const checkClaimStatus = useCallback(() => {
    setRefresh((prevRefresh) => prevRefresh + 1)
  }, [])

  useEffect(() => {
    let cancelled = false

    const fetchClaimStatus = async () => {
      if (!account) {
        setCanClaim(false)
        return
      }
      try {
        // Use the read-only helper — do not depend on a hook contract instance.
        // usePointsRewardSchoolNftContract() can change identity every render when
        // the signer promise recreates, which re-fires this effect → setState loop
        // (React error #185 / max update depth).
        const contract = getPointsRewardSchoolNftContract()
        const walletCanClaim = await contract.canClaim(account)
        if (!cancelled) {
          setCanClaim(Boolean(walletCanClaim))
        }
      } catch (error) {
        console.error('Failed to check claim status', error)
        if (!cancelled) {
          setCanClaim(false)
        }
      }
    }

    fetchClaimStatus()
    return () => {
      cancelled = true
    }
  }, [account, refresh])

  return { canClaim, checkClaimStatus }
}

interface Reward {
  gardenerId: number
  points: number
  cost: BigNumber
}

const fetchReward = async (account: string): Promise<Reward> => {
  const contract = getPointsRewardSchoolNftContract()
  const [points, gardenerId] = await Promise.all([
    contract.nextPointsToClaim(account),
    contract.nextGardenerId(account),
  ])
  const { plantCost } = await contract.gardenerCharacteristics(gardenerId)
  return { gardenerId: Number(gardenerId), points: Number(points), cost: new BigNumber(plantCost.toString()) }
}

const useNextReward = (account: string | null | undefined) => {
  const [reward, setReward] = useState<Reward>()
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!account) return undefined
    let cancelled = false
    setReward(undefined)
    setHasFailed(false)
    fetchReward(account)
      .then((result) => {
        if (!cancelled) setReward(result)
      })
      .catch((error) => {
        console.error('Failed to load the points reward', error)
        if (!cancelled) setHasFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [account])

  return { reward, hasFailed }
}

const ClaimGift: React.FC<ClaimGiftProps> = ({ onSuccess, onDismiss }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { canClaim } = useCanClaim()
  const { reward, hasFailed } = useNextReward(account)
  const plantTokenContract = usePlant()
  const pointsRewardSchoolNftContract = usePointsRewardSchoolNftContract()
  const pointsRewardSchoolNftAddress = getPointsRewardSchoolNftAddress()
  const { toastSuccess } = useToast()

  const cost = reward?.cost ?? BIG_ZERO
  const hasEnoughPlant = useHasPlantBalance(cost)
  const nft = reward && nfts.find(({ variationId }) => variationId === reward.gardenerId)

  const { isApproving, isApproved, isConfirming, isConfirmed, handleApprove, handleConfirm } =
    useApproveConfirmTransaction({
      onRequiresApproval: async () => {
        try {
          const nextReward = await fetchReward(account)
          return await hasSufficientAllowance(
            plantTokenContract,
            account,
            pointsRewardSchoolNftAddress,
            nextReward.cost,
          )
        } catch {
          return false
        }
      },
      onApprove: () => plantTokenContract.approve(pointsRewardSchoolNftAddress, APPROVED_AMOUNT.toJSON()),
      onConfirm: () => pointsRewardSchoolNftContract.mintNFT(),
      onSuccess: () => {
        toastSuccess(t('Success!'))
        onSuccess()
        onDismiss()
      },
    })

  return (
    <Modal title={t('Claim your Points Reward!')} onDismiss={onDismiss}>
      <div style={{ maxWidth: '640px' }}>
        {hasFailed && <Text>{t('Something went wrong')}</Text>}
        {!hasFailed && !reward && <Skeleton height="240px" width="320px" />}
        {nft && (
          <Grid justifyItems="center" alignContent="center" gridTemplateColumns="1fr 1fr" gridColumnGap="16px">
            <Box>
              <Text as="p">{t('Thank you for being a active user of Plantswap!')}</Text>
              <Text as="p" mb="8px">
                {t('For reaching %nextPointsChallenge% points we wanted to give you a new collectibles.', {
                  nextPointsChallenge: reward.points,
                })}
              </Text>
              <Text as="p" mb="8px">
                {t('We hope you enjoy and take care of it.')}
              </Text>
              <Text as="p" mb="24px">
                {t(
                  'Once you claim this NFT, you can use it as profile picture, trade it or placing it in the collectibles farms.',
                )}
              </Text>
            </Box>
            <Box>
              <Card>
                <CardBody>
                  <Image src={nft.images.ipfs} alt={nft.name} width={150} height={150} />
                  <Text color="warning">
                    {t('Minting cost: %displayNftCost% PLANT', { displayNftCost: getFullDisplayBalance(cost, 18, 2) })}
                  </Text>
                </CardBody>
              </Card>
              {isApproved ? (
                <Button
                  endIcon={isConfirming ? <AutoRenewIcon spin color="currentColor" /> : null}
                  isLoading={isConfirming}
                  onClick={handleConfirm}
                  disabled={!canClaim || !hasEnoughPlant || isConfirming || isConfirmed}
                >
                  {t('Claim Your Collectible')}
                </Button>
              ) : (
                <Button
                  endIcon={isApproving ? <AutoRenewIcon spin color="currentColor" /> : null}
                  isLoading={isApproving}
                  onClick={handleApprove}
                  disabled={!canClaim || isApproving}
                >
                  {t('Approve PLANT spending')}
                </Button>
              )}
              {!hasEnoughPlant && (
                <Text color="warning">
                  {t('A minimum of %num% PLANT is required', { num: getFullDisplayBalance(cost, 18, 2) })}
                </Text>
              )}
            </Box>
          </Grid>
        )}
      </div>
    </Modal>
  )
}

export default ClaimGift
