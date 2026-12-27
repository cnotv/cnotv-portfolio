import { createRouter } from 'vue-router'
import type { Router, RouterHistory } from 'vue-router'
import LandingPage from '@/views/Experiments/LandingPage/LandingPage.vue'

/**
 * Creates the router of the page.
 * @param history The browser's history, or one in memory while there is no browser.
 * @returns The router, on its way to the first route.
 */
export const createPageRouter = (history: RouterHistory): Router =>
  createRouter({
    history,
    scrollBehavior: (to, _from, savedPosition) =>
      savedPosition ?? (to.hash ? { el: to.hash } : { top: 0 }),
    routes: [
      {
        path: '/',
        name: 'landing',
        component: LandingPage
      },
      {
        path: '/:pathMatch(.*)*',
        name: 'notFound',
        redirect: '/'
      }
    ]
  })
