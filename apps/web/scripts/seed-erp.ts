/**
 * Idempotent ERP seed into Layerbase Postgres.
 *
 *   pnpm db:seed
 *   pnpm db:seed -- --force
 */
import { loadEnvFile } from './load-env'
import { seedErpStoreToDb } from '../server/db/repository'

loadEnvFile()

const force = process.argv.includes('--force')

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required')
  }
  process.env.DEMO_MODE = 'false'
  const result = await seedErpStoreToDb({ force })
  console.log(JSON.stringify({ ok: true, ...result }, null, 2))
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
