import { createSSRApp } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { LANDING_HEAD, STORIES_HEAD } from './config/site'
import { createPageRouter } from './router'

const EMPTY_APP = '<div id="app"></div>'

/** Every page with HTML of its own, and the file it is served from. */
export const PAGES = [
  { path: '/', file: 'index.html', head: LANDING_HEAD },
  { path: '/stories', file: 'stories.html', head: STORIES_HEAD }
]

/**
 * Renders a page without a browser.
 * @param path The address of the page.
 * @returns The markup the browser's own first render expects to find.
 */
export const renderPage = async (path: string): Promise<string> => {
  const router = createPageRouter(createMemoryHistory())
  await router.push(path)
  return renderToString(createSSRApp(App).use(router))
}

/**
 * Writes a page into the built HTML, for `scripts/prerender.mjs`.
 * @param template The HTML of the first page, still without its markup.
 * @param page The page to write.
 * @returns The whole document, with its own title, description and address.
 */
export const writePage = async (
  template: string,
  { path, head }: (typeof PAGES)[number]
): Promise<string> => {
  const markup = await renderPage(path)
  const replacements = [
    [EMPTY_APP, `<div id="app">${markup}</div>`],
    [`<title>${LANDING_HEAD.title}</title>`, `<title>${head.title}</title>`],
    [`content="${LANDING_HEAD.title}"`, `content="${head.title}"`],
    [`content="${LANDING_HEAD.description}"`, `content="${head.description}"`],
    [
      'rel="canonical" href="https://cnotv.xyz/"',
      `rel="canonical" href="https://cnotv.xyz${path}"`
    ],
    ['content="https://cnotv.xyz/"', `content="https://cnotv.xyz${path}"`]
  ]
  const missing = replacements.find(([from]) => !template.includes(from))
  if (missing) throw new Error(`The built HTML has no ${missing[0]} to write ${path} into`)
  return replacements.reduce((html, [from, to]) => html.split(from).join(to), template)
}
