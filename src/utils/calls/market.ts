import { DEFAULT_GAS_LIMIT } from 'config'
import { submitAndWait, OnTransactionSubmitted } from './farms'

const options = {
  gasLimit: DEFAULT_GAS_LIMIT,
}

// ethers v6 `tx.wait()` throws when a transaction reverts, so each helper resolving means success.
// Pass `onSubmitted` (e.g. from useTransactionAdder) to track the transaction once it is broadcast.

export const addTransaction = (
  plantswapMarketContract,
  sellType,
  sellTypeValue,
  buyNftElseToken,
  buyTokenAddress,
  buyTokenId,
  buyCount,
  sellNftElseToken,
  sellTokenAddress,
  sellTokenId,
  sellCount,
  isActive,
  onSubmitted?: OnTransactionSubmitted,
) =>
  submitAndWait(
    plantswapMarketContract.addTransaction(
      sellType,
      sellTypeValue,
      sellTypeValue,
      buyTokenAddress,
      buyTokenId,
      buyCount,
      sellNftElseToken,
      sellTokenAddress,
      sellTokenId,
      sellCount,
      isActive,
      options,
    ),
    onSubmitted,
  )

export const modifyTransaction = (
  plantswapMarketContract,
  listingId,
  copyListingId,
  newSellType,
  onSubmitted?: OnTransactionSubmitted,
) =>
  submitAndWait(
    plantswapMarketContract.modifyTransaction(listingId, copyListingId, newSellType, options),
    onSubmitted,
  )

export const cancelTransaction = (plantswapMarketContract, listingId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(plantswapMarketContract.cancelTransaction(listingId, options), onSubmitted)

export const claimTransaction = (plantswapMarketContract, listingId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(plantswapMarketContract.claimTransaction(listingId, options), onSubmitted)

export const closeTransaction = (
  plantswapMarketContract,
  listingId,
  extraValue,
  onSubmitted?: OnTransactionSubmitted,
) => submitAndWait(plantswapMarketContract.closeTransaction(listingId, extraValue, options), onSubmitted)

export const freezeTransaction = (plantswapMarketContract, listingId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(plantswapMarketContract.freezeTransaction(listingId, options), onSubmitted)

export const activateTransaction = (plantswapMarketContract, listingId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(plantswapMarketContract.activateTransaction(listingId, options), onSubmitted)
