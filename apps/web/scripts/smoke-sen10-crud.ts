import { createEntity, deleteEntity, listEntities } from '../server/domain/entities'
import { clearStoreCache, ensureStore, persistStore } from '../server/domain/store'

async function main() {
  clearStoreCache()
  const store = await ensureStore()
  const admin = store.users.find((u) => u.role === 'admin')
  if (!admin) throw new Error('admin user missing')

  const before = listEntities(store, 'accounts').length
  const created = createEntity(
    store,
    'accounts',
    {
      name: 'SEN10 Smoke Account',
      type: 'Retail',
      region: 'Northern',
      creditLimit: 500_000,
      terms: 'Net 30',
      status: 'Active',
    },
    admin,
  )
  await persistStore(store)

  clearStoreCache()
  const reloaded = await ensureStore()
  const found = listEntities(reloaded, 'accounts').find((a) => a.id === created.id)
  if (!found) throw new Error('created account missing after reload')

  // cleanup so shared DB stays tidy
  deleteEntity(reloaded, 'accounts', created.id, admin)
  await persistStore(reloaded)

  console.log(
    JSON.stringify({
      ok: true,
      before,
      createdId: created.id,
      reloadedName: found.name,
      cleaned: true,
    }),
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
