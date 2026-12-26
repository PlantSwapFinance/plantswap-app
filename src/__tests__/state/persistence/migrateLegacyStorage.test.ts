import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

describe('settings saved by the Redux version', () => {
  it('are in the stores as soon as they load', () => {
    const script = fileURLToPath(new URL('./loadLegacySettings.ts', import.meta.url))
    const output = execFileSync(process.execPath, [script], { encoding: 'utf8' })

    expect(JSON.parse(output.trim().split('\n').pop())).toEqual({
      isDark: true,
      userSlippageTolerance: 123,
      hashes: ['0xabc'],
      legacyKeys: [],
    })
  })
})
