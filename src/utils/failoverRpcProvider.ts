import { JsonRpcProvider } from 'ethers'
import type { JsonRpcApiProviderOptions, JsonRpcPayload, JsonRpcResult, Networkish } from 'ethers'

/** How long a node may take to answer before the next one is tried. */
const NODE_TIMEOUT_MS = 10000

/**
 * A JsonRpcProvider that moves on to the next node when one is unreachable, too slow, or answers with an
 * HTTP error or something other than JSON (e.g. the block page of a network filter). It then stays on the
 * node that answered. Errors reported by the chain itself, such as a revert, are returned as usual.
 */
export class FailoverRpcProvider extends JsonRpcProvider {
  private readonly urls: string[]

  private current: number

  constructor(urls: string[], startUrl: string, network?: Networkish, options?: JsonRpcApiProviderOptions) {
    super(startUrl, network, options)
    this.urls = urls
    this.current = Math.max(urls.indexOf(startUrl), 0)
  }

  async _send(payload: JsonRpcPayload | JsonRpcPayload[]): Promise<JsonRpcResult[]> {
    const start = this.current
    const attempt = async (offset: number): Promise<JsonRpcResult[]> => {
      const index = (start + offset) % this.urls.length
      const isLastNode = offset === this.urls.length - 1

      const request = this._getConnection()
      request.url = this.urls[index]
      request.body = JSON.stringify(payload)
      request.setHeader('content-type', 'application/json')
      if (!isLastNode) {
        request.timeout = NODE_TIMEOUT_MS
        // Another node is left, so do not wait for a throttled one (HTTP 429).
        request.retryFunc = async () => false
      }

      try {
        const response = await request.send()
        response.assertOk()
        const result = response.bodyJson
        this.current = index
        return Array.isArray(result) ? result : [result]
      } catch (error) {
        if (isLastNode) throw error
        return attempt(offset + 1)
      }
    }
    return attempt(0)
  }
}
