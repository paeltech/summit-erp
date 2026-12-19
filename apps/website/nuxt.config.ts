export default defineNuxtConfig({
  compatibilityDate: '2026-12-18',
  future: { compatibilityVersion: 4 },
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://127.0.0.1:8788',
    },
  },
  css: ['~/assets/css/site.css'],
  app: {
    head: {
      title: 'Summit Wine',
      meta: [
        { name: 'description', content: 'Published Summit Reserve wines from Tanzania.' },
      ],
    },
  },
})
