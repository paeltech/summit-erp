import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-11-14',
  future: { compatibilityVersion: 4 },
  css: ['~/assets/css/main.css'],
  modules: ['nuxt-charts'],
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
          href: 'https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Syne:wght@600;700;800&display=swap',
        },
      ],
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
})
