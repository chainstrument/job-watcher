import type { LayoutCheck } from '@/lib/cv/checks'

export function LayoutChecks({ checks }: { checks: LayoutCheck[] }) {
  if (checks.length === 0) {
    return <p className="text-sm text-emerald-300">✓ Aucun problème de mise en page détecté.</p>
  }
  return (
    <ul className="space-y-1 text-sm">
      {checks.map((c, i) => (
        <li key={i} className={c.level === 'warning' ? 'text-amber-200' : 'text-muted'}>
          {c.level === 'warning' ? '⚠ ' : 'ℹ '}
          {c.message}
        </li>
      ))}
    </ul>
  )
}
