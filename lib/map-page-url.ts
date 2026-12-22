import { type ExtendedRecordMap } from 'notion-types'
import { parsePageId, uuidToId } from 'notion-utils'

import { includeNotionIdInUrls, inversePageUrlOverrides } from './config'
import { getCanonicalPageId } from './get-canonical-page-id'
import { type Site } from './types'

/**
 * Whether a page's URL needs its Notion ID appended so it can be resolved.
 *
 * The site map only crawls one level below the root page (deeper crawls hit
 * Notion rate limits during builds), so a bare slug like `/the-design-of-work`
 * only resolves for pages in the site map or pinned in `pageUrlOverrides`.
 * Deeper pages (book chapters, pages under Projects) get `slug-<id>` URLs,
 * which resolve directly by ID with no crawl at all.
 *
 * `siteMapPageIds` is undefined when the site map couldn't be loaded in time;
 * every page except pinned ones then gets an ID URL, which always resolves.
 */
function needsIdInUrl(
  pageUuid: string,
  siteMapPageIds?: ReadonlySet<string>
): boolean {
  if (includeNotionIdInUrls) {
    return true
  }

  const id = uuidToId(pageUuid)
  if (inversePageUrlOverrides[id]) {
    return false
  }

  return !siteMapPageIds?.has(id)
}

export const mapPageUrl =
  (
    site: Site,
    recordMap: ExtendedRecordMap,
    searchParams: URLSearchParams,
    siteMapPageIds?: ReadonlySet<string>
  ) =>
  (pageId = '') => {
    const pageUuid = parsePageId(pageId, { uuid: true })!

    if (uuidToId(pageUuid) === site.rootNotionPageId) {
      return createUrl('/', searchParams)
    } else {
      return createUrl(
        `/${getCanonicalPageId(pageUuid, recordMap, {
          uuid: needsIdInUrl(pageUuid, siteMapPageIds)
        })}`,
        searchParams
      )
    }
  }

export const getCanonicalPageUrl =
  (
    site: Site,
    recordMap: ExtendedRecordMap,
    siteMapPageIds?: ReadonlySet<string>
  ) =>
  (pageId = '') => {
    const pageUuid = parsePageId(pageId, { uuid: true })!

    if (uuidToId(pageId) === site.rootNotionPageId) {
      return `https://${site.domain}`
    } else {
      return `https://${site.domain}/${getCanonicalPageId(pageUuid, recordMap, {
        uuid: needsIdInUrl(pageUuid, siteMapPageIds)
      })}`
    }
  }

function createUrl(path: string, searchParams: URLSearchParams) {
  return [path, searchParams.toString()].filter(Boolean).join('?')
}
