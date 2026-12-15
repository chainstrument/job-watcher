'use client'

import { useRouter } from 'next/navigation'
import type { Alert } from '@/generated/prisma/client'

export function AlertList({ alerts }: { alerts: Alert[] }) {
  const router = useRouter()

  async function toggle(alert: Alert) {
    await fetch(`/api/alerts/${alert.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !alert.enabled }),
    })
    router.refresh()
  }

  async function remove(id: string) {
    if (!confirm('Supprimer cette alerte ?')) return
    await fetch(`/api/alerts/${id}`, { method: 'DELETE' })
    router.refresh()
  }

  if (alerts.length === 0) {
    return <p className="text-sm text-muted py-4">Aucune alerte configurée.</p>
  }

  return (
    <ul className="space-y-3">
      {alerts.map((alert) => (
        <li key={alert.id}
          className={`bg-panel border border-line rounded-lg px-5 py-4 flex items-start justify-between gap-4 ${!alert.enabled ? 'opacity-50' : ''}`}>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-fg">{alert.name}</span>
              {!alert.enabled && (
                <span className="text-xs bg-raised text-muted px-2 py-0.5 rounded-full">Désactivée</span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-muted">
              {alert.keywords.length > 0 && <span>Mots-clés : {alert.keywords.join(', ')}</span>}
              {alert.stack.length > 0 && <span>Stack : {alert.stack.join(', ')}</span>}
              {alert.location && <span>Localisation : {alert.location}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => toggle(alert)}
              className="text-xs px-3 py-1 border border-line rounded-full hover:border-line-strong transition-colors">
              {alert.enabled ? 'Désactiver' : 'Activer'}
            </button>
            <button onClick={() => remove(alert.id)}
              className="text-xs px-3 py-1 border border-red-400/30 text-red-300 rounded-full hover:bg-red-400/10 transition-colors">
              Supprimer
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
