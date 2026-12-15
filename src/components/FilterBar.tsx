'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'

const STATUS_TABS = [
  { value: 'todo', label: 'À traiter' },
  { value: 'saved', label: 'Sauvegardées' },
  { value: 'ignored', label: 'Ignorées' },
  { value: 'all', label: 'Toutes' },
]

const CONTRACT_TYPES = ['CDI', 'CDD']

export function FilterBar({ status }: { status: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [q, setQ] = useState(params.get('q') ?? '')

  function push(updates: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    next.delete('page')
    const qs = next.toString()
    startTransition(() => router.push(qs ? `/?${qs}` : '/'))
  }

  const contract = params.get('contract')

  return (
    <div className={`space-y-3 transition-opacity ${pending ? 'opacity-60' : ''}`}>
      <div className="flex gap-1 border-b border-line">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => push({ status: tab.value === 'todo' ? null : tab.value })}
            className={`px-3 py-2 text-sm -mb-px border-b-2 transition-colors cursor-pointer ${
              status === tab.value
                ? 'border-accent text-fg font-medium'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex-1 min-w-60"
          onSubmit={(e) => {
            e.preventDefault()
            push({ q: q.trim() || null })
          }}
        >
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un poste, une entreprise… (Entrée)"
            className="w-full bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
          />
        </form>

        {CONTRACT_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => push({ contract: contract === type ? null : type })}
            className={`text-xs px-3 py-2 rounded-md border transition-colors cursor-pointer ${
              contract === type
                ? 'bg-accent/15 text-accent border-accent/40'
                : 'border-line text-muted hover:text-fg hover:border-line-strong'
            }`}
          >
            {type}
          </button>
        ))}

        {(params.get('q') || contract) && (
          <button
            onClick={() => {
              setQ('')
              push({ q: null, contract: null })
            }}
            className="text-xs px-3 py-2 text-subtle hover:text-fg cursor-pointer"
          >
            ✕ Effacer
          </button>
        )}
      </div>
    </div>
  )
}
