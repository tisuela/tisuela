import { type ExtendedRecordMap } from 'notion-types'
import { parsePageId } from 'notion-utils'

import type { PageProps } from './types'
import * as acl from './acl'
import { environment, pageUrlAdditions, pageUrlOverrides, site } from './config'
import { db } from './db'
import { getSiteMap } from './get-site-map'
import { getPage } from './notion'

export async function resolveNotionPage(
  domain: string,
  rawPageId?: string
): Promise<PageProps> {
  let pageId: string | undefined
  let recordMap: ExtendedRecordMap

  if (rawPageId && rawPageId !== 'index') {
    pageId = parsePageId(rawPageId)!

    if (!pageId) {
      // check if the site configuration provides an override or a fallback for
      // the page's URI
      const override =
        pageUrlOverrides[rawPageId] || pageUrlAdditions[rawPageId]

      if (override) {
        pageId = parsePageId(override)!
      }
    }

    const useUriToPageIdCache = true
    const cacheKey = `uri-to-page-id:${domain}:${environment}:${rawPageId}`
    // TODO: should we use a TTL for these mappings or make them permanent?
    // const cacheTTL = 8.64e7 // one day in milliseconds
    const cacheTTL = undefined // disable cache TTL

    if (!pageId && useUriToPageIdCache) {
      try {
        // check if the database has a cached mapping of this URI to page ID
        pageId = await db.get(cacheKey)

        // console.log(`redis get "${cacheKey}"`, pageId)
      } catch (err: any) {
        // ignore redis errors
        console.warn(`redis error get "${cacheKey}"`, err.message)
      }
    }

    if (pageId) {
      recordMap = await getPage(pageId)
    } else {
      // handle mapping of user-friendly canonical page paths to Notion page IDs
      // e.g., /developer-x-entrepreneur versus /71201624b204481f862630ea25ce62fe
      const siteMap = await getSiteMap()
      pageId = siteMap?.canonicalPageMap[rawPageId]

      if (pageId) {
        // TODO: we're not re-using the page recordMap from siteMaps because it is
        // cached aggressively
        // recordMap = siteMap.pageMap[pageId]

        recordMap = await getPage(pageId)

        if (useUriToPageIdCache) {
          try {
            // update the database mapping of URI to pageId
            await db.set(cacheKey, pageId, cacheTTL)

            // console.log(`redis set "${cacheKey}"`, pageId, { cacheTTL })
          } catch (err: any) {
            // ignore redis errors
            console.warn(`redis error set "${cacheKey}"`, err.message)
          }
        }
      } else {
        // note: we're purposefully not caching URI to pageId mappings for 404s
        return {
          error: {
            message: `Not found "${rawPageId}"`,
            statusCode: 404
          }
        }
      }
    }
  } else {
    pageId = site.rootNotionPageId

    recordMap = await getPage(pageId)
  }

  const props: PageProps = {
    site,
    recordMap,
    pageId,
    siteMapPageIds: await getSiteMapPageIds()
  }
  return { ...props, ...(await acl.pageAcl(props)) }
}

// How long a request-time render waits for the site map before falling back
const siteMapBudgetMs = 2000
const isBuild = process.env.NEXT_PHASE === 'phase-production-build'

/**
 * IDs of the pages in the site map, so links to them can use bare slugs.
 *
 * The site map crawl is memoized per process but takes ~10s on a cold server,
 * which would blow the function timeout. At request time it gets a short
 * budget: if it isn't ready, links fall back to `slug-<id>` URLs (which always
 * resolve) and the crawl keeps going for later renders. Builds wait for it so
 * prerendered pages get clean slugs.
 */
async function getSiteMapPageIds(): Promise<string[] | undefined> {
  const ids = getSiteMap().then((siteMap) =>
    Object.values(siteMap.canonicalPageMap).map((id) =>
      parsePageId(id, { uuid: false })!
    )
  )
  const failed = ids.catch((err: any) => {
    console.warn('unable to load site map for page links', err.message)
    return undefined
  })

  if (isBuild) {
    return failed
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const timedOut = new Promise<undefined>((resolve) => {
    timer = setTimeout(resolve, siteMapBudgetMs, undefined)
  })

  try {
    return await Promise.race([failed, timedOut])
  } finally {
    clearTimeout(timer)
  }
}
