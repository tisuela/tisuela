import * as React from 'react'

import * as config from '@/lib/config'

import styles from './styles.module.css'

const links = [
  config.github && {
    label: 'GitHub',
    href: `https://github.com/${config.github}`
  },
  config.linkedin && {
    label: 'LinkedIn',
    href: `https://www.linkedin.com/in/${config.linkedin}`
  },
  { label: 'RSS', href: '/feed' }
].filter(Boolean) as Array<{ label: string; href: string }>

export function FooterImpl() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className={styles.siteFooter}>
      <span>
        © {currentYear} {config.author}
      </span>

      <nav className={styles.footerLinks} aria-label='Elsewhere'>
        {links.map(({ label, href }) => {
          const isExternal = href.startsWith('http')

          return (
            <a
              key={label}
              href={href}
              {...(isExternal
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              {label}
            </a>
          )
        })}
      </nav>
    </footer>
  )
}

export const Footer = React.memo(FooterImpl)
