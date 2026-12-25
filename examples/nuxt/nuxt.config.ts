export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@umstack/vue/nuxt'],
  umstack: {
    prefix: 'Um',
    css: true,
    composables: true,
  },
})
