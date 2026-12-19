#!/usr/bin/env node
/**
 * Local orchestration: admin (publish fixtures) + public-api + website.
 * Does not deploy and does not change DNS.
 */
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')

const jobs = [
  { name: 'web', command: 'pnpm', args: ['--filter', 'web', 'dev'] },
  { name: 'public-api', command: 'pnpm', args: ['--filter', 'public-api', 'dev'] },
  { name: 'website', command: 'pnpm', args: ['--filter', 'website', 'dev'] },
]

const children = jobs.map((job) => {
  const child = spawn(job.command, job.args, {
    cwd: root,
    env: {
      ...process.env,
      NUXT_PUBLIC_API_BASE: process.env.NUXT_PUBLIC_API_BASE || 'http://127.0.0.1:8788',
    },
    stdio: 'inherit',
  })
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${job.name} exited with ${code}`)
    }
  })
  return child
})

function shutdown() {
  for (const child of children) child.kill('SIGTERM')
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
