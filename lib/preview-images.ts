import ky from 'ky'
import lqip from 'lqip-modern'
import {
  type ExtendedRecordMap,
  type PreviewImage,
  type PreviewImageMap
} from 'notion-types'
import { getPageImageUrls, normalizeUrl } from 'notion-utils'
import pMap from 'p-map'
import pMemoize from 'p-memoize'

import { defaultPageCover, defaultPageIcon } from './config'
import { db } from './db'
import { mapImageUrl } from './map-image-url'

// How long a request-time render waits for preview images. Each one means
// downloading the full-size original, and without redis nothing is shared
// between servers, so a cold render could otherwise blow the function timeout.
const previewImageBudgetMs = 4000
const isBuild = process.env.NEXT_PHASE === 'phase-production-build'

export async function getPreviewImageMap(
  recordMap: ExtendedRecordMap
): Promise<PreviewImageMap> {
  const urls: string[] = getPageImageUrls(recordMap, {
    mapImageUrl
  })
    .concat([defaultPageIcon, defaultPageCover].filter(Boolean))
    .filter(Boolean)

  // Images that miss the budget render without a blur placeholder; their
  // previews keep generating (memoized) for later renders. Builds wait.
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = isBuild
    ? undefined
    : new Promise<null>((resolve) => {
        timer = setTimeout(resolve, previewImageBudgetMs, null)
      })

  try {
    const entries = await pMap(
      urls,
      async (url) => {
        const cacheKey = normalizeUrl(url)
        const previewImage = getPreviewImage(url, { cacheKey })
        return [
          cacheKey,
          await (deadline
            ? Promise.race([previewImage, deadline])
            : previewImage)
        ] as const
      },
      {
        concurrency: 8
      }
    )

    return Object.fromEntries(entries)
  } finally {
    clearTimeout(timer)
  }
}

async function createPreviewImage(
  url: string,
  { cacheKey }: { cacheKey: string }
): Promise<PreviewImage | null> {
  try {
    try {
      const cachedPreviewImage = await db.get(cacheKey)
      if (cachedPreviewImage) {
        return cachedPreviewImage
      }
    } catch (err: any) {
      // ignore redis errors
      console.warn(`redis error get "${cacheKey}"`, err.message)
    }

    const body = await ky(url).arrayBuffer()
    const result = await lqip(body)
    console.log('lqip', { ...result.metadata, url, cacheKey })

    const previewImage = {
      originalWidth: result.metadata.originalWidth,
      originalHeight: result.metadata.originalHeight,
      dataURIBase64: result.metadata.dataURIBase64
    }

    try {
      await db.set(cacheKey, previewImage)
    } catch (err: any) {
      // ignore redis errors
      console.warn(`redis error set "${cacheKey}"`, err.message)
    }

    return previewImage
  } catch (err: any) {
    console.warn('failed to create preview image', url, err.message)
    return null
  }
}

export const getPreviewImage = pMemoize(createPreviewImage)
