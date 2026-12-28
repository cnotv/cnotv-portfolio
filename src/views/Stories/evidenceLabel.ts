/**
 * Names a link by its address: a pull request by its number, anything else by its site and path.
 * @param url The address.
 * @returns The words of the link.
 */
export const getEvidenceLabel = (url: string): string => {
  const pullRequest = /\/pull\/(\d+)$/.exec(url)
  return pullRequest ? `Pull request #${pullRequest[1]}` : url.replace(/^https:\/\//, '')
}
