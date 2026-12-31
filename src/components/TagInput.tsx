'use client'

import { useState } from 'react'
import { parseTags, searchKey } from '@/lib/target'

const MAX_SUGGESTIONS = 12

export function TagInput({ name, initial, suggestions }: { name: string; initial: string[]; suggestions: string[] }) {
  const [tags, setTags] = useState(initial)
  const [draft, setDraft] = useState('')

  const add = (value: string) => {
    setTags((current) => parseTags([...current, value].join(',')))
    setDraft('')
  }

  const used = new Set(tags.map(searchKey))
  const draftKey = searchKey(draft)
  const matches = suggestions
    .filter((s) => !used.has(searchKey(s)) && searchKey(s).includes(draftKey))
    .slice(0, MAX_SUGGESTIONS)

  return (
    <div>
      <input type="hidden" name={name} value={[...tags, draft].join(',')} />
      <div className="mt-1 flex flex-wrap items-center gap-1.5 bg-canvas border border-line rounded-lg px-3 py-2 focus-within:border-accent">
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 text-xs bg-accent-strong/20 text-accent px-2 py-0.5 rounded">
            {tag}
            <button
              type="button"
              aria-label={`Retirer le tag ${tag}`}
              onClick={() => setTags(tags.filter((t) => t !== tag))}
              className="hover:text-fg cursor-pointer"
            >
              ×
            </button>
          </span>
        ))}
        <input
          aria-label="Ajouter un tag"
          value={draft}
          onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) {
              e.preventDefault()
              add(draft)
            } else if (e.key === 'Backspace' && !draft) {
              setTags(tags.slice(0, -1))
            }
          }}
          placeholder={tags.length === 0 ? 'ex : paris 9e, startup, symfony' : ''}
          className="flex-1 min-w-32 bg-transparent text-sm text-fg focus:outline-none"
        />
      </div>
      {matches.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {matches.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="text-xs border border-line text-muted px-2 py-0.5 rounded hover:text-fg hover:border-line-strong cursor-pointer"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
