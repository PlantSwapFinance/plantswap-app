import request, { gql } from 'graphql-request'
import { ProposalState } from 'state/types'

// The public Snapshot hub. snapshot.org refuses to be framed, so proposals are read here and votes happen on snapshot.box.
export const SNAPSHOT_HUB_GRAPHQL = 'https://hub.snapshot.org/graphql'
export const SNAPSHOT_SPACE = 'plantswap.eth'
export const SNAPSHOT_SPACE_URL = `https://snapshot.box/#/s:${SNAPSHOT_SPACE}`

export const getSnapshotProposalUrl = (id: string) => `${SNAPSHOT_SPACE_URL}/proposal/${id}`

export interface SnapshotProposal {
  id: string
  title: string
  body: string
  state: ProposalState
  start: number
  end: number
  choices: string[]
  scores: number[]
  scores_total: number
  votes: number
}

export const fetchSnapshotProposals = async (first = 20): Promise<SnapshotProposal[]> => {
  const response: { proposals: SnapshotProposal[] } = await request(
    SNAPSHOT_HUB_GRAPHQL,
    gql`
      query Proposals($first: Int!, $space: String!) {
        proposals(
          first: $first
          skip: 0
          where: { space_in: [$space], flagged: false }
          orderBy: "created"
          orderDirection: desc
        ) {
          id
          title
          body
          state
          start
          end
          choices
          scores
          scores_total
          votes
        }
      }
    `,
    { first, space: SNAPSHOT_SPACE },
  )
  return response.proposals
}
