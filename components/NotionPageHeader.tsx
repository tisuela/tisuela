import type * as types from 'notion-types'
import cs from 'classnames'
import * as React from 'react'
import { Header, useNotionContext } from 'react-notion-x'

import { author, navigationLinks, navigationStyle } from '@/lib/config'
import { MoonIcon } from '@/lib/icons/moon'
import { SunIcon } from '@/lib/icons/sun'
import { useDarkMode } from '@/lib/use-dark-mode'

import styles from './styles.module.css'

function ToggleThemeButton() {
  const { hasMounted, isDarkMode, toggleDarkMode } = useDarkMode()

  return (
    <button
      type='button'
      className={cs(styles.themeToggle, !hasMounted && styles.hidden)}
      onClick={toggleDarkMode}
      aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {hasMounted && isDarkMode ? <MoonIcon /> : <SunIcon />}
    </button>
  )
}

/**
 * Quiet-column header: name on the left, plain text links and the theme
 * toggle on the right. No bar, background or breadcrumbs. Wraps onto two
 * rows on narrow phones instead of hiding links behind a menu.
 */
export function NotionPageHeader({
  block
}: {
  block: types.CollectionViewPageBlock | types.PageBlock
}) {
  const { components, mapPageUrl } = useNotionContext()

  if (navigationStyle === 'default') {
    return <Header block={block} />
  }

  return (
    <header className={styles.siteHeader}>
      <components.PageLink href='/' className={styles.siteName}>
        {author}
      </components.PageLink>

      <nav className={styles.siteNav} aria-label='Main'>
        {navigationLinks?.map((link, index) => {
          if (link?.pageId) {
            return (
              <components.PageLink
                href={mapPageUrl(link.pageId)}
                key={index}
                className={styles.navLink}
              >
                {link.title}
              </components.PageLink>
            )
          }

          if (link?.url) {
            return (
              <components.Link
                href={link.url}
                key={index}
                className={styles.navLink}
              >
                {link.title}
              </components.Link>
            )
          }

          return null
        })}

        <ToggleThemeButton />
      </nav>
    </header>
  )
}
