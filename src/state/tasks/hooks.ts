/**
 * Tasks have no campaigns of their own on chain yet (`config/constants/tasks.ts` is a draft of them), so they
 * are the achievements of the wallet.
 */
export { useFetchAchievements as useFetchTasks, useAchievements as useTasks } from '../achievements/hooks'
