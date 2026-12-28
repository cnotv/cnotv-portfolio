import { createRouter } from 'vue-router'
import type { Router, RouterHistory } from 'vue-router'
import { LANDING_HEAD, STORIES_HEAD } from '@/config/site'
import LandingPage from '@/views/Experiments/LandingPage/LandingPage.vue'
import StoriesPage from '@/views/Stories/StoriesPage.vue'

/**
 * Creates the router of the site.
 * @param history The browser's history, or one in memory while there is no browser.
 * @returns The router, on its way to the first route.
 */
export const createPageRouter = (history: RouterHistory): Router =>
  createRouter({
    history,
    scrollBehavior: (to, from, savedPosition) => {
      if (savedPosition) return savedPosition
      if (to.hash) return { el: to.hash }
      // Another category changes the list below the choice, not the place on the page.
      return to.name === 'stories' && from.name === 'stories' ? false : { top: 0 }
    },
    routes: [
      {
        path: '/',
        name: 'landing',
        component: LandingPage,
        meta: LANDING_HEAD
      },
      {
        path: '/stories',
        name: 'stories',
        component: StoriesPage,
        meta: STORIES_HEAD
      },
      {
        path: '/:pathMatch(.*)*',
        name: 'notFound',
        redirect: '/'
      }
    ]
  })
