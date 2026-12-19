import { z } from 'zod'
import { useStore, persistStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'
import { postEvent } from '../../../utils/posting'

const schema = z.object({
  tripId: z.string().min(1),
  eta: z.string().min(1),
  vehicle: z.string().min(1).optional(),
  driver: z.string().min(1).optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'procurement.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existingId = store.idempotency[body.idempotencyKey]
  if (existingId) {
    return { trip: store.trips.find((t) => t.id === existingId), reused: true }
  }

  const trip = store.trips.find((t) => t.id === body.tripId)
  if (!trip) throw createError({ statusCode: 404, statusMessage: 'Trip not found' })
  if (trip.status !== 'Scheduled') {
    throw createError({ statusCode: 400, statusMessage: 'Only scheduled trips can be rescheduled' })
  }

  trip.eta = body.eta
  if (body.vehicle) trip.vehicle = body.vehicle
  if (body.driver) trip.driver = body.driver
  store.idempotency[body.idempotencyKey] = trip.id

  postEvent(user, {
    type: 'TripRescheduled',
    sourceType: 'InboundTrip',
    sourceId: trip.id,
    idempotencyKey: body.idempotencyKey,
    payload: { eta: trip.eta, vehicle: trip.vehicle, driver: trip.driver },
  })

  await persistStore()
  return { trip, reused: false }
})
