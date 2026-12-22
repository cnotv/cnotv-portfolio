import { createRouter, createWebHistory } from 'vue-router'
import { PAGE_HEADS } from '@/config/site'
import { LEGAL_NOTICE, PRIVACY_POLICY } from '@/views/Legal/config'
import { updatePageHead } from '@/utils/pageHead'
import LandingPage from '@/views/Experiments/LandingPage/LandingPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, _from, savedPosition) =>
    savedPosition ?? (to.hash ? { el: to.hash } : { top: 0 }),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: LandingPage
    },
    {
      path: '/legal-notice',
      name: 'legalNotice',
      component: () => import('@/views/Legal/LegalPage.vue'),
      props: { text: LEGAL_NOTICE }
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/Legal/LegalPage.vue'),
      props: { text: PRIVACY_POLICY }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'notFound',
      redirect: '/'
    }
  ]
})

router.afterEach(({ name, path }) => {
  const head = Object.entries(PAGE_HEADS).find(([page]) => page === name)?.[1]
  if (head) updatePageHead({ ...head, path })
})

export default router
