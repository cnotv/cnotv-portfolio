import '@fontsource/libre-caslon-display'
import '@fontsource-variable/instrument-sans'
import './assets/styles/_variables.scss'
import './style.css'

import { createApp, createSSRApp } from 'vue'
import { createWebHistory } from 'vue-router'
import App from './App.vue'
import { createPageRouter } from './router'
import * as Sentry from '@sentry/vue'
import { prefersReducedMotion } from '@/utils/prefersReducedMotion'
import { useUmami } from '@/utils/umami'

const { loadUmami } = useUmami()

const container = document.querySelector('#app')
// The built HTML already holds the page, and taking it over keeps what is on the screen. With less
// motion the page is laid out differently, so then it is drawn anew, as it is on the dev server.
const isTakenOver = Boolean(container?.hasChildNodes()) && !prefersReducedMotion()
const app = isTakenOver ? createSSRApp(App) : createApp(App)
const router = createPageRouter(createWebHistory(import.meta.env.BASE_URL))

Sentry.init({
  app,
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_SENTRY_RELEASE,
  // IP addresses and cookies are personal data under the GDPR; errors are useful without them
  sendDefaultPii: false
})

// Umami counts the portfolio only (plan limits). The same image also answers lab.cnotv.xyz
// until the portfolio moves to its own repository, so every other host sends nothing.
loadUmami({
  websiteId: import.meta.env.VITE_UMAMI_WEBSITE_ID,
  domains: 'cnotv.xyz'
})

app.use(router)
router.afterEach(({ meta }) => {
  if (typeof meta.title === 'string') document.title = meta.title
})

// Until the first route is known there is nothing that matches the HTML.
void router.isReady().then(() => app.mount('#app'))
