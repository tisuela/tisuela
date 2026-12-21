// used for rendering equations (optional)
import 'katex/dist/katex.min.css'
// core styles shared by all of react-notion-x (required)
import 'react-notion-x/styles.css'
// global styles shared across the entire site
import '@/styles/global.css'
// global style overrides for notion
import '@/styles/notion.css'
// global style overrides for prism theme (optional)
import '@/styles/prism-theme.css'

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import localFont from 'next/font/local'

import * as config from '@/lib/config'

import { Providers } from './providers'

// Newsreader and Inter (SIL Open Font License), latin subset, self-hosted from
// app/fonts so builds and dev don't depend on reaching Google Fonts.
const serif = localFont({
  src: [
    {
      path: './fonts/newsreader-latin.woff2',
      weight: '200 800',
      style: 'normal'
    },
    {
      path: './fonts/newsreader-latin-italic.woff2',
      weight: '200 800',
      style: 'italic'
    }
  ],
  variable: '--font-serif',
  display: 'swap'
})

const sans = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  variable: '--font-sans',
  display: 'swap'
})

export const metadata: Metadata = {
  metadataBase: new URL(config.host),
  title: config.name,
  description: config.description,
  manifest: '/manifest.json',
  icons: {
    icon: [
      {
        url: '/favicon.svg',
        type: 'image/svg+xml',
        sizes: 'any'
      },
      {
        url: '/favicon.png',
        type: 'image/png',
        sizes: '32x32'
      }
    ],
    apple: '/apple-touch-icon.png'
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black'
  },
  alternates: {
    types: {
      'application/rss+xml': [
        {
          url: '/feed',
          title: config.name
        }
      ]
    }
  },
  openGraph: {
    type: 'website',
    siteName: config.name,
    title: config.name,
    description: config.description
  },
  twitter: {
    card: 'summary',
    creator: config.twitter ? `@${config.twitter}` : undefined,
    title: config.name,
    description: config.description
  },
  other: {
    'mobile-web-app-capable': 'yes'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    {
      media: '(prefers-color-scheme: light)',
      color: '#fcfcfa'
    },
    {
      media: '(prefers-color-scheme: dark)',
      color: '#0e0e0d'
    }
  ]
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang='en'
      className={`${serif.variable} ${sans.variable}`}
      suppressHydrationWarning
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
