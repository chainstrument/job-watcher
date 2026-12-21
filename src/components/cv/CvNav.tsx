'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/cv', label: 'Tableau de bord' },
  { href: '/cv/parcours', label: 'Mon parcours' },
  { href: '/cv/apercu', label: 'Aperçu & export' },
  { href: '/cv/lettres', label: 'Lettres' },
  { href: '/cv/import', label: 'Importer' },
]

export function CvNav() {
  const pathname = usePathname()
  return (
    <nav className="print:hidden flex gap-1 border-b border-line mb-6 overflow-x-auto">
      {TABS.map((tab) => {
        const active = tab.href === '/cv' ? pathname === '/cv' || pathname.startsWith('/cv/versions') : pathname.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
              active ? 'border-accent text-fg font-medium' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
