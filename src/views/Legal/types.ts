/** One part of a legal text. */
interface LegalSection {
  heading: string
  paragraphs: string[]
  /** What only the site's owner can fill in, shown highlighted until it is replaced. */
  missing?: string[]
}

/** A legal page: its title and its parts. */
export interface LegalText {
  title: string
  sections: LegalSection[]
}
