import { type Block } from 'notion-types'
import { getBlockValue, getPageProperty } from 'notion-utils'
import { useNotionContext } from 'react-notion-x'

// Date properties to use for the byline, in order of preference
const preferredDateNames = ['published', 'date', 'created']

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  // Notion date-only values parse as UTC midnight; format them in UTC so the
  // day doesn't shift (and server and client render the same text)
  timeZone: 'UTC'
})

/**
 * The byline under a post's title, in place of Notion's property table
 * (tags, created date, etc.): just the post's date.
 */
export function PostByline({ block }: { block: Block }) {
  const { recordMap } = useNotionContext()
  const collection = getBlockValue(recordMap.collection?.[block.parent_id])
  const schema = collection?.schema ?? {}

  const dateNames = Object.values(schema)
    .filter((property) => property.type === 'date')
    .map((property) => property.name)
    .toSorted((a, b) => rank(a) - rank(b))

  let timestamp: number | undefined
  for (const name of dateNames) {
    const value = getPageProperty<number | number[]>(name, block, recordMap)
    const start = Array.isArray(value) ? value[0] : value
    if (typeof start === 'number' && !Number.isNaN(start)) {
      timestamp = start
      break
    }
  }

  if (timestamp === undefined) {
    return null
  }

  const date = new Date(timestamp)

  return (
    <p className='post-byline'>
      <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
    </p>
  )
}

function rank(name: string) {
  const index = preferredDateNames.indexOf(name.toLowerCase())
  return index === -1 ? preferredDateNames.length : index
}
