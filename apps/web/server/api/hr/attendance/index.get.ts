import { assertCan } from '../../../domain/permissions'
import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.read')
  const store = useStore()
  return { attendance: store.hrAttendance || [], exceptions: store.attendanceExceptions }
})
