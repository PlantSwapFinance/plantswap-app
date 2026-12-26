import memoizeAsync from 'utils/memoizeAsync'

const setup = (answers: (string | null | Error)[]) => {
  const asked: number[] = []
  const read = memoizeAsync(
    async (id: number) => {
      asked.push(id)
      const answer = answers[asked.length - 1]
      if (answer instanceof Error) throw answer
      return answer
    },
    (id) => String(id),
  )
  return { asked, read }
}

describe('memoizeAsync', () => {
  it('asks once for callers that want the same thing, together or later', async () => {
    const { asked, read } = setup(['a'])
    expect(await Promise.all([read(1), read(1)])).toEqual(['a', 'a'])
    expect(await read(1)).toBe('a')
    expect(asked).toEqual([1])
  })

  it('asks for each key', async () => {
    const { asked, read } = setup(['a', 'b'])
    expect(await read(1)).toBe('a')
    expect(await read(2)).toBe('b')
    expect(asked).toEqual([1, 2])
  })

  it('asks again after a refused or failed read', async () => {
    const { asked, read } = setup([null, new Error('offline'), 'a'])
    expect(await read(1)).toBeNull()
    await expect(read(1)).rejects.toThrow('offline')
    expect(await read(1)).toBe('a')
    expect(asked).toHaveLength(3)
  })
})
