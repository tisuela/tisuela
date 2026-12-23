import { type Block } from 'notion-types'
import { useNotionContext } from 'react-notion-x'

import { getPostDate, postDateFormat } from '@/lib/get-post-date'

/**
 * The byline under a post's title, in place of Notion's property table
 * (tags, created date, etc.): just the post's date.
 */
export function PostByline({ block }: { block: Block }) {
  const { recordMap } = useNotionContext()
  const date = getPostDate(block, recordMap)

  if (!date) {
    return null
  }

  return (
    <p className='post-byline'>
      <time dateTime={date.toISOString()}>{postDateFormat.format(date)}</time>
    </p>
  )
}
