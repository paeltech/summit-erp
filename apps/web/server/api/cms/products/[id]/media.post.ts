import { addCmsMedia } from '../../../../domain/cms'
import { assertCan } from '../../../../domain/permissions'
import { requireUser } from '../../../../utils/session'
import { ensureStore } from '../../../../domain/store'
import { putCmsObject } from '../../../../utils/cms-media'
import { newId } from '../../../../utils/posting'

export default defineEventHandler(async (event) => {
  await ensureStore()
  const user = await requireUser(event)
  assertCan(user.role, 'cms.write')
  const id = getRouterParam(event, 'id') || ''
  const form = await readMultipartFormData(event)
  const file = form?.find((part) => part.name === 'file' && part.data)
  const alt = String(form?.find((part) => part.name === 'alt')?.data?.toString() || '')
  const approved = String(form?.find((part) => part.name === 'approved')?.data?.toString() || 'true') !== 'false'
  if (!file?.data) {
    throw createError({ statusCode: 400, statusMessage: 'Image file is required' })
  }
  const mediaId = newId('MED')
  const filename = (file.filename || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_')
  const key = `cms/${id}/${mediaId}-${filename}`
  const url = await putCmsObject(key, new Uint8Array(file.data), file.type || 'application/octet-stream', event)
  const media = await addCmsMedia({
    id: mediaId,
    productId: id,
    r2Key: key,
    url,
    alt,
    sortOrder: 0,
    approved,
  })
  return { media }
})
