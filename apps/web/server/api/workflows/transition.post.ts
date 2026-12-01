import { z } from 'zod'
import { withStoreMutation } from '../../domain/store'
import { applyWorkflowTransition, availableActions } from '../../domain/workflows'
import type { WorkflowMachine } from '../../domain/status-machines'
import { requireUser } from '../../utils/session'

const bodySchema = z.object({
  machine: z.enum([
    'requisition',
    'purchaseOrder',
    'inspection',
    'workOrder',
    'invoice',
    'opportunity',
  ]),
  id: z.string().min(1),
  action: z.string().min(1),
  note: z.string().optional(),
  idempotencyKey: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = bodySchema.parse(await readBody(event))

  try {
    return await withStoreMutation((store) => {
      const result = applyWorkflowTransition(store, user, {
        machine: body.machine as WorkflowMachine,
        id: body.id,
        action: body.action,
        note: body.note,
        idempotencyKey: body.idempotencyKey,
      })
      return {
        ok: true,
        ...result,
        nextActions: availableActions(store, body.machine as WorkflowMachine, body.id),
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transition failed'
    throw createError({ statusCode: 400, statusMessage: message })
  }
})
