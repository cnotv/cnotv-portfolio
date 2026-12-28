/** A link with its own words, for one that its address doesn't explain. */
interface StoryLink {
  label: string
  url: string
}

/** One thing done at work or beside it. */
export interface CareerStory {
  id: string
  title: string
  /** The company, or that it was a personal project. */
  organisation: string
  categories: string[]
  /** One line for the list, before the story is opened. It says so when the part was a small one. */
  summary: string
  /** The parts of the story. One stays empty when there is nothing true to say. */
  situation: string
  task: string
  action: string
  result: string
  /** Addresses that prove the story. */
  evidence: string[]
  /**
   * The issues behind the work, from epics to single ones. They led to finished work, unless the
   * story itself says that it was left in progress.
   */
  epics: StoryLink[]
}

/** A category as people read it and as the address of the page names it. */
export interface StoryCategory {
  name: string
  slug: string
}
