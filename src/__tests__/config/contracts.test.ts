import contracts from 'config/constants/contracts'

// A contract that is not deployed yet has an empty address.
const deployed = Object.entries(contracts).filter(([, address]) => address[56])

describe('Config contracts', () => {
  it.each(deployed)('Contract %s has a unique address', (_key, address) => {
    expect(deployed.filter(([, other]) => other[56] === address[56])).toHaveLength(1)
  })
})
