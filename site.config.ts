import { siteConfig } from './lib/site-config'

export default siteConfig({
  // the site's root Notion page (required)
  rootNotionPageId: '898a0e4211f1493d9b35a138aad12912',

  // if you want to restrict pages to a single notion workspace (optional)
  // (this should be a Notion ID; see the docs for how to extract this)
  rootNotionSpaceId: null,

  // basic site info (required)
  name: 'tisuela',
  domain: 'tisuela.com',
  author: 'Nathaniel Tisuela',

  // open graph metadata (optional)
  description: 'Nathaniel Tisuela - Software Engineer',

  // social usernames (optional)
  twitter: 'ntisuela',
  github: 'tisuela',
  linkedin: 'tisuela',
  // newsletter: '#', // optional newsletter URL
  // youtube: '#', // optional youtube channel name or `channel/UCGbXXXXXXXXXXXXXXXXXXXXXX`

  // default notion icon and cover images for site-wide consistency (optional)
  // page-specific values will override these site-wide defaults
  defaultPageIcon: null,
  defaultPageCover: null,
  defaultPageCoverPosition: 0.5,

  // whether or not to enable support for LQIP preview images (optional)
  isPreviewImageSupportEnabled: true,

  // whether or not redis is enabled for caching generated preview images (optional)
  // NOTE: if you enable redis, you need to set the `REDIS_HOST` and `REDIS_PASSWORD`
  // environment variables. see the readme for more info
  isRedisEnabled: false,

  // map of notion page IDs to URL paths (optional)
  // any pages defined here will override their default URL paths
  // example:
  //
  // pageUrlOverrides: {
  //   '/foo': '067dd719a912471ea9a3ac10710e7fdf',
  //   '/bar': '0be6efce9daf42688f65c76b89f8eb27'
  // }
  //
  // /tabs and /aaah sit two levels below the root page, deeper than the site map
  // crawl, so they only resolve when pinned here
  pageUrlOverrides: {
    '/tabs': '4fae8f39125b46a0a61d0667de917700',
    '/aaah': '4b331b071fd945da8f325af44c9dae0b'
  },

  isSearchEnabled: false,

  // whether to use the default notion navigation style or a custom one with links to
  // important pages
  navigationStyle: 'custom',
  navigationLinks: [
    {
      title: 'Library',
      pageId: '8b391484ef9841c0af890e1a9a792041'
    },
    {
      title: 'Missions',
      pageId: '35ea1f3d681d80b3bbf6d3ca8af17eec'
    },
    {
      title: 'Projects',
      pageId: '5b6b9eb1582c4339970ad54fe508c0e2'
    }
  ]
})
