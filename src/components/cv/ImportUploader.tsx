'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { buttonClass } from '@/components/cv/fields'

export function ImportUploader() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setUploading(true)
    try {
      const res = await fetch('/api/cv/import', { method: 'POST', body: new FormData(e.currentTarget) })
      const body = await res.json().catch(() => ({ error: `Erreur serveur (${res.status}).` }))
      if (!res.ok) throw new Error(body.error ?? `Erreur ${res.status}`)
      router.push(`/cv/import/${body.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setUploading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        type="file"
        name="file"
        required
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-raised file:px-3 file:py-2 file:text-fg hover:file:bg-line cursor-pointer"
      />
      {error && <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{error}</p>}
      <button type="submit" disabled={uploading} className={buttonClass}>
        {uploading ? 'Extraction en cours…' : 'Importer et analyser'}
      </button>
    </form>
  )
}
