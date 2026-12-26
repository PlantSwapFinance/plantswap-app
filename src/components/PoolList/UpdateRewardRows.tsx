import React from 'react'
import BigNumber from 'bignumber.js'
import { AutoRenewIcon, Button } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { useBlock } from 'state/block/hooks'
import { AmountRow, DetailRow } from './details'
import useWalletTransaction from './useWalletTransaction'

interface UpdateRewardRowsProps {
  account: string
  /** Undefined while it is being read. */
  lastUpdateBlock: BigNumber | string | undefined
  /** The actions that update the contract on their own. */
  automaticUpdates: string
  onUpdate: () => Promise<unknown>
}

/** How long ago a contract claimed its rewards, with a button that makes it claim them now. */
const UpdateRewardRows: React.FC<UpdateRewardRowsProps> = ({
  account,
  lastUpdateBlock,
  automaticUpdates,
  onUpdate,
}) => {
  const { t } = useTranslation()
  const { toastSuccess } = useToast()
  const { currentBlock } = useBlock()
  const { send, isPending } = useWalletTransaction()
  const blocksSinceUpdate = currentBlock - Number(lastUpdateBlock)
  // NaN until the last update is known, and negative until the current block is.
  const isLoading = !(blocksSinceUpdate >= 0)

  const handleUpdate = async () => {
    if (await send(onUpdate)) toastSuccess(t('Rewards updated'))
  }

  return (
    <>
      <AmountRow
        small
        label={t('Block count since last update')}
        value={blocksSinceUpdate}
        unit={` ${t('Blocks').toLowerCase()}`}
        isLoading={isLoading}
      />
      {account && (
        <DetailRow
          small
          label={t('Update the reward pending')}
          isLoading={isLoading}
          tooltip={
            <div>
              {t(
                'Updating the contract will claim the pending reward for the contract and make them available for distribution.',
              )}
              <br />
              {t('The total token earn is counting only token reward that has already been claim.')}
              <br />
              <br />
              {automaticUpdates}
              <br />
              <br />
              {t('If you experience issue at sending tx. trigger the update, then try again.')}
            </div>
          }
        >
          <Button
            scale="xs"
            variant="secondary"
            onClick={handleUpdate}
            isLoading={isPending}
            endIcon={isPending ? <AutoRenewIcon spin color="currentColor" width="14px" /> : null}
          >
            {t('Update reward')}
          </Button>
        </DetailRow>
      )}
    </>
  )
}

export default UpdateRewardRows
