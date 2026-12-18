import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'
import { getCmsObject } from '../../../utils/cms-media'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'cms.read')
  const raw = getRouterParam(event, 'key')
  const joined = Array.isArray(raw) ? raw.join('/') : String(raw || '')
  const key = decodeURIComponent(joined)
  if (!key.startsWith('cms/') || key.includes('..')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid media key' })
  }
  const object = await getCmsObject(key, event)
  if (!object) throw createError({ statusCode: 404, statusMessage: 'Media not found' })
  setHeader(event, 'content-type', object.contentType)
  return object.bytes
})
