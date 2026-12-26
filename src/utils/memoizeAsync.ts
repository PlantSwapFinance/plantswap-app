/**
 * Shares the answer of an async read between the callers that ask for the same thing.
 * A null answer or an error means the read failed: it is not kept, so the next caller tries again.
 */
const memoizeAsync = <Args extends unknown[], T>(
  read: (...args: Args) => Promise<T | null>,
  getKey: (...args: Args) => string,
) => {
  const answers = new Map<string, Promise<T | null>>()

  return (...args: Args): Promise<T | null> => {
    const key = getKey(...args)
    const known = answers.get(key)
    if (known) return known

    const answer = read(...args).then(
      (value) => {
        if (value === null) answers.delete(key)
        return value
      },
      (error) => {
        answers.delete(key)
        throw error
      },
    )
    answers.set(key, answer)
    return answer
  }
}

export default memoizeAsync
