import { parsePageId } from 'notion-utils'

import { host, rootNotionPageId } from '@/lib/config'
import { getSiteMap } from '@/lib/get-site-map'
import type { SiteMap } from '@/lib/types'

export const revalidate = 28_800

export async function GET() {
  const siteMap = await getSiteMap()

  return new Response(createSitemap(siteMap), {
    headers: {
      'Cache-Control': 'public, max-age=28800, stale-while-revalidate=28800',
      'Content-Type': 'text/xml'
    }
  })
}

const createSitemap = (siteMap: SiteMap) =>
  `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
      <loc>${host}/</loc>
    </url>

    ${Object.entries(siteMap.canonicalPageMap)
      // the root page is served at "/"; its title slug redirects there
      .filter(
        ([, pageId]) =>
          parsePageId(pageId, { uuid: false }) !== rootNotionPageId
      )
      .map(([canonicalPagePath]) =>
        `
          <url>
            <loc>${host}/${canonicalPagePath}</loc>
          </url>
        `.trim()
      )
      .join('')}
  </urlset>
`
