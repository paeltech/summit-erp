import { useStore } from '../domain/store'
import { getSessionUser } from '../utils/session'
import { toSessionUser } from '../utils/session-payload'

export default defineEventHandler(async (event) => {
  const store = useStore()
  const user = await getSessionUser(event)
  return {
    facility: store.facilities[0],
    metrics: store.metrics,
    user: user ? toSessionUser(user) : null,
  }
})

