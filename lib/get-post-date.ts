import { type Block, type ExtendedRecordMap } from 'notion-types'
import { getBlockValue, getPageProperty } from 'notion-utils'

// Date properties to use for a post's date, in order of preference
const preferredDateNames = ['published', 'date', 'created']

export const postDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  // Notion date-only values parse as UTC midnight; format them in UTC so the
  // day doesn't shift (and server and client render the same text)
  timeZone: 'UTC'
})

/**
 * A post's date: the first filled-in date property of its collection,
 * preferring "published", then "date", then "created".
 */
export function getPostDate(
  block: Block,
  recordMap: ExtendedRecordMap
): Date | undefined {
  const collection = getBlockValue(recordMap.collection?.[block.parent_id])
  const schema = collection?.schema ?? {}

  const dateNames = Object.values(schema)
    .filter((property) => property.type === 'date')
    .map((property) => property.name)
    .toSorted((a, b) => rank(a) - rank(b))

  for (const name of dateNames) {
    const value = getPageProperty<number | number[]>(name, block, recordMap)
    const start = Array.isArray(value) ? value[0] : value
    if (typeof start === 'number' && !Number.isNaN(start)) {
      return new Date(start)
    }
  }

  return undefined
}

function rank(name: string) {
  const index = preferredDateNames.indexOf(name.toLowerCase())
  return index === -1 ? preferredDateNames.length : index
}
