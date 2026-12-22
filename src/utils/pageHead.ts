import { SITE_URL } from '@/config/site'

interface PageHead {
  title: string
  description: string
  path: string
}

const setAttribute = (selector: string, attribute: string, value: string): void =>
  document.head.querySelector(selector)?.setAttribute(attribute, value)

/**
 * Gives the page being shown its own title, description and address, so its tab, search result and
 * share preview describe it rather than the first page that was opened.
 * @param head The page's title, description and path.
 */
export const updatePageHead = ({ title, description, path }: PageHead): void => {
  const url = `${SITE_URL}${path}`
  document.title = title
  setAttribute('meta[name="description"]', 'content', description)
  setAttribute('link[rel="canonical"]', 'href', url)
  setAttribute('meta[property="og:title"]', 'content', title)
  setAttribute('meta[property="og:description"]', 'content', description)
  setAttribute('meta[property="og:url"]', 'content', url)
}
