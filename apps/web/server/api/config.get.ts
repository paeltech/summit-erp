import { useStore } from '../domain/store'
import { requireUser } from '../utils/session'
import { activeOptions } from '../domain/config'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const store = useStore()
  const cfg = store.config
  return {
    productCategories: activeOptions(cfg.productCategories),
    procurementCategories: activeOptions(cfg.procurementCategories),
    crmRegions: activeOptions(cfg.crmRegions),
    accountTypes: activeOptions(cfg.accountTypes),
    departments: activeOptions(cfg.departments),
    priorities: activeOptions(cfg.priorities),
    qcStatuses: activeOptions(cfg.qcStatuses),
    labeling: cfg.labeling,
    facilities: store.facilities,
  }
})
