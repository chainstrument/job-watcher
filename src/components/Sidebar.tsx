'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type NavItem = { href: string; label: string; icon: React.ReactNode }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const NAV: NavItem[] = [
  { href: '/', label: 'Offres', icon: <Icon d="M4 7h16M4 12h16M4 17h10" /> },
  { href: '/companies', label: 'Entreprises', icon: <Icon d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M3 21h18" /> },
  { href: '/la-bonne-boite', label: 'La Bonne Boîte', icon: <Icon d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5" /> },
  { href: '/targets', label: 'À postuler', icon: <Icon d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1zM12 7v6M9 10h6" /> },
  { href: '/applications', label: 'Postulé', icon: <Icon d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /> },
  { href: '/partners', label: 'Partenaires', icon: <Icon d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /> },
  { href: '/alerts', label: 'Alertes', icon: <Icon d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /> },
  { href: '/sources', label: 'Sources', icon: <Icon d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16M5 19h.01" /> },
  { href: '/cv', label: 'CV', icon: <Icon d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5zM14 3v5h5M9 13h6M9 17h6M9 9h2" /> },
  { href: '/stats', label: 'Stats', icon: <Icon d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
]

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/' || pathname.startsWith('/jobs/')
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Sidebar({ stats, footer }: { stats: React.ReactNode; footer: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <aside className="print:hidden md:fixed md:inset-y-0 md:left-0 md:w-60 bg-panel border-b md:border-b-0 md:border-r border-line flex md:flex-col">
      <div className="px-5 py-4 md:py-5 flex items-center gap-2 shrink-0">
        <span className="w-2 h-2 rounded-full bg-accent" />
        <Link href="/" className="font-semibold tracking-tight text-fg">
          Job Watcher
        </Link>
      </div>

      <nav className="flex md:flex-col gap-1 px-2 md:px-3 overflow-x-auto md:overflow-visible items-center md:items-stretch flex-1">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors ${
                active ? 'bg-raised text-fg font-medium' : 'text-muted hover:text-fg hover:bg-raised/60'
              }`}
            >
              <span className={active ? 'text-accent' : ''}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="hidden md:block px-5 py-4 border-t border-line space-y-3">
        {stats}
        {footer}
      </div>
    </aside>
  )
}
