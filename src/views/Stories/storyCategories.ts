import type { CareerStory, StoryCategory } from './types'

const toSlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^\da-z]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Lists the categories to choose from.
 * @param stories The stories to choose between.
 * @returns Every category once, in alphabetical order.
 */
export const listCategories = (stories: CareerStory[]): StoryCategory[] =>
  [...new Set(stories.flatMap(({ categories }) => categories))]
    .sort((first, second) => first.localeCompare(second, 'en'))
    .map((name) => ({ name, slug: toSlug(name) }))

/**
 * Finds the stories of a category.
 * @param stories The stories to look through.
 * @param slug The category as the address names it.
 * @returns Its stories in the same order, or all of them when there is no such category.
 */
export const findStories = (stories: CareerStory[], slug: string): CareerStory[] => {
  const category = listCategories(stories).find((listed) => listed.slug === slug)
  return category ? stories.filter(({ categories }) => categories.includes(category.name)) : stories
}
