import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** Minimal .env loader for CLI scripts (no dotenv dependency). */
export function loadEnvFile(file = resolve(process.cwd(), '.env')) {
  if (!existsSync(file)) return
  const text = readFileSync(file, 'utf8')
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}
