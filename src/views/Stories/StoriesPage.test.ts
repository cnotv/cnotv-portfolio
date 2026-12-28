import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { App } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { createPageRouter } from '@/router'
import { STORIES } from './config'
import StoriesPage from './StoriesPage.vue'

let host: HTMLElement
let app: App

const open = async (address: string): Promise<void> => {
  const router = createPageRouter(createMemoryHistory())
  await router.push(address)
  app = createApp(StoriesPage).use(router)
  app.mount(host)
  await nextTick()
}
const listShownTitles = (): (string | null)[] =>
  [...host.querySelectorAll<HTMLElement>('details')]
    .filter(({ style }) => style.display !== 'none')
    .map((story) => story.querySelector('h2')!.textContent)
const listCurrent = (): (string | null)[] =>
  [...host.querySelectorAll('nav [aria-current]')].map(({ textContent }) => textContent)

beforeEach(() => {
  host = document.createElement('div')
})

afterEach(() => app.unmount())

describe('StoriesPage', () => {
  it('shows the first stories, and the rest when asked', async () => {
    // Arrange
    await open('/stories')
    const first = listShownTitles()

    // Act
    host.querySelector('button')!.click()
    await nextTick()

    // Assert
    expect(first).toEqual(STORIES.slice(0, 8).map(({ title }) => title))
    expect(listShownTitles()).toEqual(STORIES.map(({ title }) => title))
    expect(host.querySelector('button')).toBeNull()
  })

  it.each([
    { address: '/stories', current: ['All'] },
    { address: '/stories?category=ci-cd', current: ['CI/CD'] },
    { address: '/stories?category=unknown', current: ['All'] }
  ])('marks $current as chosen on $address', async ({ address, current }) => {
    await open(address)

    expect(listCurrent()).toEqual(current)
  })

  it('shows the stories of the category in the address', async () => {
    await open('/stories?category=ci-cd')

    expect(listShownTitles()).toEqual(
      STORIES.filter(({ categories }) => categories.includes('CI/CD')).map(({ title }) => title)
    )
  })

  it('names the company of every story and links all of its evidence', async () => {
    // Act
    await open('/stories')

    // Assert
    const facts = [...host.querySelectorAll('.story__facts')].map(({ textContent }) => textContent)
    const urls = [...host.querySelectorAll('details a')].map((link) => link.getAttribute('href'))
    expect(facts).toEqual(
      STORIES.map(({ organisation, categories }) => `${organisation} · ${categories.join(', ')}`)
    )
    expect(urls).toEqual(
      STORIES.flatMap(({ epics, evidence }) => [...epics.map(({ url }) => url), ...evidence])
    )
  })

  it('leaves out the parts of a story that are empty', async () => {
    // Act
    await open('/stories')

    // Assert
    const parts = [...host.querySelectorAll('dd')].map(({ textContent }) => textContent)
    expect(parts).toEqual(
      STORIES.flatMap(({ situation, task, action, result }) =>
        [situation, task, action, result].filter(Boolean)
      )
    )
  })
})
