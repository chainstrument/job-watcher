'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

export function BackLink({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter()

  return (
    <Link
      href={fallback}
      onClick={(e) => {
        if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
          e.preventDefault()
          router.back()
        }
      }}
      className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
    >
      ← {label}
    </Link>
  )
}
