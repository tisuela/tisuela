import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import ky from 'ky'
import { ImageResponse } from 'next/og'
import { type PageBlock } from 'notion-types'
import {
  getBlockTitle,
  getBlockValue,
  getPageProperty,
  parsePageId
} from 'notion-utils'

import * as libConfig from '@/lib/config'
import { getPostDate, postDateFormat } from '@/lib/get-post-date'
import { mapImageUrl } from '@/lib/map-image-url'
import { notion } from '@/lib/notion-api'
import { type NotionPageInfo, type PageError } from '@/lib/types'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const pageId = parsePageId(
    searchParams.get('id') || libConfig.rootNotionPageId
  )
  if (!pageId) {
    return new Response('Invalid notion page id', { status: 400 })
  }

  const pageInfoOrError = await getNotionPageInfo({ pageId })
  if (pageInfoOrError.type === 'error') {
    return Response.json(
      { error: pageInfoOrError.error.message },
      { status: pageInfoOrError.error.statusCode }
    )
  }

  const pageInfo = pageInfoOrError.data

  const fonts = await loadFonts()
  const titleSize = pageInfo.title.length > 48 ? 52 : 64

  // Matches the site: paper background, full-bleed cover, serif title,
  // bronze accent (tokens in styles/global.css)
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#fcfcfa',
        color: '#1a1a18'
      }}
    >
      {pageInfo.image && (
        <img
          src={pageInfo.image}
          style={{
            width: '100%',
            height: 260,
            objectFit: 'cover',
            objectPosition: pageInfo.imageObjectPosition ?? 'center'
          }}
        />
      )}

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: pageInfo.image ? '44px 72px 48px' : '96px 72px 56px'
        }}
      >
        <div
          style={{
            display: 'flex',
            fontFamily: 'Newsreader',
            fontWeight: 500,
            fontSize: pageInfo.image ? titleSize : titleSize + 16,
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
            maxWidth: 1000
          }}
        >
          {pageInfo.title}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: 'Inter',
            fontSize: 26
          }}
        >
          <div style={{ display: 'flex', color: '#8a5a2b', fontWeight: 500 }}>
            {libConfig.domain}
          </div>
          {pageInfo.detail && pageInfo.detail !== libConfig.domain && (
            <div style={{ display: 'flex', color: '#6f6f6a' }}>
              {pageInfo.detail}
            </div>
          )}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts,
      // let the CDN keep it: rendering takes a few seconds and link
      // unfurlers re-fetch often
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
      }
    }
  )
}

let fontsPromise: Promise<Fonts> | undefined

function loadFonts() {
  fontsPromise ??= readFonts()
  return fontsPromise
}

// Satori can't read woff2, so these are woff copies of the site's fonts
type Fonts = NonNullable<
  NonNullable<ConstructorParameters<typeof ImageResponse>[1]>['fonts']
>

async function readFonts(): Promise<Fonts> {
  const dir = join(process.cwd(), 'assets/fonts')
  const [newsreader, inter400, inter500] = await Promise.all([
    readFile(join(dir, 'newsreader-latin-500-normal.woff')),
    readFile(join(dir, 'inter-latin-400-normal.woff')),
    readFile(join(dir, 'inter-latin-500-normal.woff'))
  ])

  return [
    { name: 'Newsreader', data: newsreader, weight: 500, style: 'normal' },
    { name: 'Inter', data: inter400, weight: 400, style: 'normal' },
    { name: 'Inter', data: inter500, weight: 500, style: 'normal' }
  ]
}

async function getNotionPageInfo({
  pageId
}: {
  pageId: string
}): Promise<
  | { type: 'success'; data: NotionPageInfo }
  | { type: 'error'; error: PageError }
> {
  const recordMap = await notion.getPage(pageId)

  const keys = Object.keys(recordMap?.block || {})
  const block = getBlockValue(recordMap?.block?.[keys[0]!])

  if (!block) {
    throw new Error('Invalid recordMap for page')
  }

  const blockSpaceId = block.space_id

  if (
    blockSpaceId &&
    libConfig.rootNotionSpaceId &&
    blockSpaceId !== libConfig.rootNotionSpaceId
  ) {
    return {
      type: 'error',
      error: {
        statusCode: 400,
        message: `Notion page "${pageId}" belongs to a different workspace.`
      }
    }
  }

  const isBlogPost =
    block.type === 'page' && block.parent_table === 'collection'
  const title = getBlockTitle(block, recordMap) || libConfig.name

  const imageCoverPosition =
    (block as PageBlock).format?.page_cover_position ??
    libConfig.defaultPageCoverPosition
  const imageObjectPosition = imageCoverPosition
    ? `center ${(1 - imageCoverPosition) * 100}%`
    : undefined

  const imageBlockUrl = mapImageUrl(
    getPageProperty<string>('Social Image', block, recordMap) ||
      (block as PageBlock).format?.page_cover,
    block
  )
  const imageFallbackUrl = mapImageUrl(libConfig.defaultPageCover, block)

  const image = await getCompatibleImageUrl(imageBlockUrl, imageFallbackUrl)

  const author =
    getPageProperty<string>('Author', block, recordMap) || libConfig.author

  const postDate = isBlogPost ? getPostDate(block, recordMap) : undefined
  const date = postDate ? postDateFormat.format(postDate) : undefined
  const detail = date || author || libConfig.domain

  const pageInfo: NotionPageInfo = {
    pageId,
    title,
    image,
    imageObjectPosition,
    author,
    detail
  }

  return {
    type: 'success',
    data: pageInfo
  }
}

async function isUrlReachable(
  url: string | undefined | null
): Promise<boolean> {
  if (!url) {
    return false
  }

  try {
    await ky.head(url)
    return true
  } catch {
    return false
  }
}

async function getCompatibleImageUrl(
  url: string | undefined | null,
  fallbackUrl: string | undefined | null
): Promise<string | undefined> {
  const image = (await isUrlReachable(url)) ? url : fallbackUrl

  if (image) {
    const imageUrl = new URL(image)

    if (imageUrl.host === 'images.unsplash.com') {
      if (!imageUrl.searchParams.has('w')) {
        imageUrl.searchParams.set('w', '1200')
        imageUrl.searchParams.set('fit', 'max')
        return imageUrl.toString()
      }
    }
  }

  return image ?? undefined
}
