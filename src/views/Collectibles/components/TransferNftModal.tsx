import React, { useState } from 'react'
import styled from 'styled-components'
import { isAddress } from 'ethers'
import { Button, Input, Modal, Text } from '@plantswap/uikit'
import { getAddressByType } from 'utils/collectibles'
import { Nft } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { useERC721 } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait } from 'utils/calls'
import InfoRow from './InfoRow'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

interface TransferNftModalProps {
  nft: Nft
  tokenIds: number[]
  onSuccess: () => any
  onDismiss?: () => void
}

const Value = styled(Text)`
  font-weight: 600;
`

const ModalContent = styled.div`
  margin-bottom: 16px;
`

const Actions = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-gap: 8px;
`

const Label = styled.label`
  color: ${({ theme }) => theme.colors.text};
  display: block;
  margin-bottom: 8px;
  margin-top: 24px;
`

const TransferNftModal: React.FC<TransferNftModalProps> = ({ nft, tokenIds, onSuccess, onDismiss }) => {
  const [isLoading, setIsLoading] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState(null)
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const contract = useERC721(getAddressByType(nft.type))
  const { toastSuccess } = useToast()
  const addTransaction = useTransactionAdder()

  const handleConfirm = async () => {
    try {
      const isValidAddress = isAddress(value)

      if (!isValidAddress) {
        setError(t('Please enter a valid wallet address'))
      } else {
        const txPromise = contract.transferFrom(account, value, tokenIds[0])
        setIsLoading(true)
        // ethers v6 tx.wait() throws if the transaction reverts, so resolving means it succeeded
        await submitAndWait(txPromise, (tx) =>
          addTransaction(tx, { summary: `Transfer ${nft.name} NFT #${tokenIds[0]}` }),
        )
        onDismiss()
        onSuccess()
        toastSuccess(t('NFT successfully transferred!'))
      }
    } catch (err) {
      console.error('Unable to transfer NFT:', err)
      setError(t('Unable to transfer NFT'))
      setIsLoading(false)
    }
  }

  const handleChange = (evt: React.ChangeEvent<HTMLInputElement>) => {
    const { value: inputValue } = evt.target
    setValue(inputValue)
  }

  return (
    <Modal title={t('Transfer NFT')} onDismiss={onDismiss}>
      <ModalContent>
        {error && (
          <Text color="failure" mb="8px">
            {error}
          </Text>
        )}
        <InfoRow>
          <Text>{t('Transferring')}:</Text>
          <Value>{t('1x %nftName% NFT', { nftName: nft.name })}</Value>
        </InfoRow>
        <Label htmlFor="transferAddress">{t('Receiving address')}:</Label>
        <Input
          id="transferAddress"
          name="address"
          type="text"
          placeholder={t('Paste address')}
          value={value}
          onChange={handleChange}
          isWarning={error}
          disabled={isLoading}
        />
      </ModalContent>
      <Actions>
        <Button width="100%" variant="secondary" onClick={onDismiss}>
          {t('Cancel')}
        </Button>
        <Button width="100%" onClick={handleConfirm} disabled={!account || isLoading || !value}>
          {t('Confirm')}
        </Button>
      </Actions>
    </Modal>
  )
}

export default TransferNftModal
