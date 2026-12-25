// Set when the user picks a wallet in the connect modal, until an account shows up.
// The reconnect at page load goes through the same `login`, so only the modal can tell them apart.
let connecting = false

export const markWalletConnectIntent = (): void => {
  connecting = true
}

/** Whether the user asked for this connection. Answers yes once per request. */
export const consumeWalletConnectIntent = (): boolean => {
  const wasConnecting = connecting
  connecting = false
  return wasConnecting
}
