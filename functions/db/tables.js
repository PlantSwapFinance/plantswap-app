/**
 * Table registry: maps the JSON field names used by the frontend API onto real
 * Postgres columns. Fields not listed here are kept in the `extra` JSONB column
 * so nothing is ever dropped.
 *
 * Column spec: [jsonKey, column, type, options]
 *   type:    text | int | bool | ts | jsonb
 *   wallet:  true -> wallet address, stored lowercase
 *   fk:      true -> foreign key to users(user_id); the user row is auto-created
 */
const WALLET = { wallet: true }
const WALLET_FK = { wallet: true, fk: true }

const farmsActivityColumns = [
  ['cfId', 'cf_id', 'int'],
  ['address', 'user_id', 'text', WALLET_FK],
  ['tokenId', 'token_id', 'int'],
  ['variationId', 'variation_id', 'int'],
  ['isApproving', 'is_approving', 'bool'],
  ['isApproved', 'is_approved', 'bool'],
  ['isStaked', 'is_staked', 'bool'],
  ['approveDate', 'approve_date', 'ts'],
  ['stakedDate', 'staked_date', 'ts'],
  ['unstakedDate', 'unstaked_date', 'ts']
]

const tables = {
  users: {
    table: 'users',
    conflict: 'user_id',
    updatedAt: 'CASE WHEN users.user_id IS NULL THEN NOW() ELSE users.updated_at END',
    columns: [
      ['userId', 'user_id', 'text', WALLET],
      ['username', 'username', 'text'],
      ['email', 'email', 'text'],
      ['telephone', 'telephone', 'text'],
      ['userType', 'user_type', 'text'],
      ['password', 'password', 'text'],
      ['hasRegistered', 'has_registered', 'bool'],
      ['profile', 'profile', 'jsonb'],
      // maintained by the trigger on transactions (migrations/004), never written by clients
      ['transactionsCount', 'transactions_count', 'int']
    ],
    readOnly: ['transactionsCount']
  },
  usersTypes: {
    table: 'users_types',
    columns: [
      ['userTypeId', 'user_type_id', 'text'],
      ['userTypeName', 'name', 'text'],
      ['userTypeCode', 'code', 'text'],
      ['userTypeInternalDescription', 'internal_description', 'text'],
      ['userTypePublicDescription', 'public_description', 'text']
    ]
  },
  usersSetting: {
    table: 'users_setting',
    conflict: 'user_id',
    columns: [['userId', 'user_id', 'text', WALLET_FK]]
  },
  usersAccess: {
    table: 'users_access',
    columns: [
      ['userAccessId', 'user_access_id', 'text'],
      ['userAccessType', 'access_type', 'text'],
      ['userId', 'user_id', 'text', WALLET_FK],
      ['userTypeCode', 'user_type_code', 'text'],
      ['userAccessPageShortName', 'page_short_name', 'text'],
      ['userAccessPagesActionId', 'pages_action_id', 'text']
    ]
  },
  usernames: {
    table: 'usernames',
    conflict: 'user_id',
    columns: [
      ['userId', 'user_id', 'text', WALLET_FK],
      ['username', 'username', 'text']
    ]
  },
  pages: {
    table: 'pages',
    columns: [
      ['pageId', 'page_id', 'text'],
      ['pageName', 'name', 'text'],
      ['pageShortName', 'short_name', 'text'],
      ['pageDescription', 'description', 'text']
    ]
  },
  pagesAccess: {
    table: 'pages_access',
    columns: [['pageId', 'page_id', 'text']]
  },
  collectiblesFarms: {
    table: 'collectibles_farms',
    columns: [['cfId', 'cf_id', 'int']]
  },
  collectiblesFarmsBags: {
    table: 'collectibles_farms_bags',
    columns: farmsActivityColumns
  },
  collectiblesFarmsLogs: {
    table: 'collectibles_farms_logs',
    columns: farmsActivityColumns
  },
  unchainedDatas: {
    table: 'unchained_datas',
    columns: [
      ['dataType', 'data_type', 'text'],
      ['value', 'value', 'text']
    ],
    // dateAdded / dateUpdated are redundant with created_at / updated_at
    ignore: ['dateAdded', 'dateUpdated']
  },
  unchainedLogDatas: {
    table: 'unchained_log_datas',
    columns: [
      ['dataId', 'data_id', 'text'],
      ['dataType', 'data_type', 'text'],
      ['value', 'value', 'text'],
      // not always a wallet (e.g. 'test'), so no FK and no lowercasing
      ['userId', 'user_id', 'text']
    ],
    ignore: ['dateAdded', 'dateUpdated']
  },
  transactions: {
    table: 'transactions',
    conflict: 'tx_hash',
    updatedAt: 'transactions.updated_at',
    columns: [
      ['txHash', 'tx_hash', 'text'],
      ['userId', 'user_id', 'text', WALLET_FK],
      ['chainId', 'chain_id', 'int'],
      ['contractAddress', 'contract_address', 'text', WALLET],
      ['contractName', 'contract_name', 'text'],
      ['action', 'action', 'text'],
      ['params', 'params', 'jsonb'],
      ['summary', 'summary', 'text'],
      ['status', 'status', 'text'],
      ['blockNumber', 'block_number', 'int']
    ]
  },
  events: {
    table: 'events',
    conflict: ['tx_hash', 'log_index'],
    updatedAt: 'events.updated_at',
    columns: [
      ['txHash', 'tx_hash', 'text'],
      ['logIndex', 'log_index', 'int'],
      ['contractAddress', 'contract_address', 'text', WALLET],
      ['contractName', 'contract_name', 'text'],
      ['eventName', 'event_name', 'text'],
      ['args', 'args', 'jsonb'],
      ['blockNumber', 'block_number', 'int']
      // user_id is not sent: the database fills it from the transaction (migration 006)
    ]
  },
  burnEvents: {
    table: 'burn_events',
    conflict: ['tx_hash', 'log_index'],
    columns: [
      ['txHash', 'tx_hash', 'text'],
      ['logIndex', 'log_index', 'int'],
      ['chainId', 'chain_id', 'int'],
      ['tokenAddress', 'token_address', 'text', WALLET],
      ['fromAddress', 'from_address', 'text', WALLET],
      ['burnerAddress', 'burner_address', 'text', WALLET],
      ['amount', 'amount', 'text'],
      ['blockNumber', 'block_number', 'int'],
      ['burnedAt', 'burned_at', 'ts'],
      ['source', 'source', 'text']
    ]
  },
  visitors: {
    table: 'visitors',
    conflict: 'user_id',
    updatedAt: 'GREATEST(visitors.updated_at, NOW())',
    columns: [['address', 'user_id', 'text', WALLET_FK]],
    ignore: ['dateAdded']
  }
}

module.exports = tables
