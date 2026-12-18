import { assertCmsContentWrite, saveCmsContent } from '../../../../domain/cms'
import { assertCan } from '../../../../domain/permissions'
import { requireUser } from '../../../../utils/session'
import { ensureStore } from '../../../../domain/store'

export default defineEventHandler(async (event) => {
  await ensureStore()
  const user = await requireUser(event)
  assertCan(user.role, 'cms.write')
  const id = getRouterParam(event, 'id') || ''
  const body = (await readBody(event)) as Record<string, unknown>
  assertCmsContentWrite(body || {})
  const patch: Record<string, string> = {}
  for (const key of [
    'marketingDescription',
    'tastingNotes',
    'foodPairing',
    'servingRecommendations',
    'seoTitle',
    'seoDescription',
  ] as const) {
    if (key in (body || {})) patch[key] = String(body[key] ?? '')
  }
  const content = await saveCmsContent(id, patch, user.id)
  return { content }
})
