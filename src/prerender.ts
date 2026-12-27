import { createSSRApp } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { createPageRouter } from './router'

/**
 * Renders the page without a browser, for `scripts/prerender.mjs` to write into the built HTML.
 * @returns The markup the browser's own first render expects to find.
 */
export const renderPage = async (): Promise<string> => {
  const router = createPageRouter(createMemoryHistory())
  await router.push('/')
  return renderToString(createSSRApp(App).use(router))
}
