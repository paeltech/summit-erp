import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  future: { compatibilityVersion: 4 },
  css: ['~/assets/css/main.css'],
  modules: ['nuxt-charts'],
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['qrcode', 'clsx', 'tailwind-merge', 'class-variance-authority'],
    },
  },
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    betterAuthSecret: process.env.BETTER_AUTH_SECRET || 'summit-dev-secret-change-me',
    public: {
      appName: 'Summit ERP',
      // Demo only when explicitly true, or when no DATABASE_URL is configured
      demoMode: process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL && process.env.DEMO_MODE !== 'false'),
    },
  },
  app: {
    head: {
      title: 'Summit ERP',
      meta: [
        { name: 'description', content: 'Summit Wine operating system — Make & Trace, Sell & Settle, Run & Improve' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap',
        },
      ],
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
  // Cloudflare applies every matching _headers rule; keep most-specific Cache-Control.
  hooks: {
    'nitro:init'(nitro) {
      nitro.hooks.hook('compiled', async () => {
        const base = nitro.options.baseURL.replace(/\/$/, '')
        const rules = Object.entries(nitro.options.routeRules)
          .filter(([, rule]) => rule.headers)
          .sort(([a], [b]) => a.split('/').length - b.split('/').length)
          .map(([path, rule]) =>
            [
              base + path.replace('/**', '/*'),
              ...Object.entries(rule.headers!).flatMap(([name, value]) => [
                `  ! ${name}`,
                `  ${name}: ${value}`,
              ]),
            ].join('\n'),
          )
        await writeFile(join(nitro.options.output.publicDir, '_headers'), `${rules.join('\n')}\n`)
      })
    },
  },
})
