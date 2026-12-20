'use client'

import { useRef, useState } from 'react'
import { CvMarkdown } from '@/components/cv/CvMarkdown'

type Props = { id: string; name: string; label: React.ReactNode; defaultValue: string; placeholder?: string; className: string }

const tabClass = (active: boolean) =>
  `px-2.5 py-1 text-xs rounded-md cursor-pointer ${active ? 'bg-raised text-fg' : 'text-muted hover:text-fg'}`

const toolClass = 'px-2 py-1 text-xs rounded-md text-muted hover:text-fg hover:bg-raised cursor-pointer'

export function MarkdownField({ id, name, label, defaultValue, placeholder, className }: Props) {
  const [value, setValue] = useState(defaultValue)
  const [preview, setPreview] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  const apply = (change: (text: string, start: number, end: number) => { text: string; start: number; end: number }) => {
    const el = ref.current
    if (!el) return
    const next = change(el.value, el.selectionStart, el.selectionEnd)
    setValue(next.text)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(next.start, next.end)
    })
  }

  const wrap = (marker: string) =>
    apply((text, start, end) => {
      const selected = text.slice(start, end) || 'texte'
      return {
        text: text.slice(0, start) + marker + selected + marker + text.slice(end),
        start: start + marker.length,
        end: start + marker.length + selected.length,
      }
    })

  const prefixLines = (prefix: string) =>
    apply((text, start, end) => {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1
      const block = text.slice(lineStart, end)
      const prefixed = block
        .split('\n')
        .map((line) => (line.startsWith(prefix) ? line : prefix + line))
        .join('\n')
      return { text: text.slice(0, lineStart) + prefixed + text.slice(end), start: lineStart, end: lineStart + prefixed.length }
    })

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-muted">
          {label}
        </label>
        <div className="flex items-center gap-1">
          {!preview && (
            <>
              <button type="button" title="Gras" onClick={() => wrap('**')} className={`${toolClass} font-bold`}>B</button>
              <button type="button" title="Italique" onClick={() => wrap('*')} className={`${toolClass} italic`}>I</button>
              <button type="button" title="Puce" onClick={() => prefixLines('- ')} className={toolClass}>• Puce</button>
              <button type="button" title="Sous-titre" onClick={() => prefixLines('### ')} className={toolClass}>Sous-titre</button>
              <span className="w-px h-4 bg-line mx-1" />
            </>
          )}
          <button type="button" onClick={() => setPreview(false)} className={tabClass(!preview)}>Écrire</button>
          <button type="button" onClick={() => setPreview(true)} className={tabClass(preview)}>Aperçu</button>
        </div>
      </div>
      <textarea
        ref={ref}
        id={id}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={Math.min(18, Math.max(6, value.split('\n').length + 1))}
        placeholder={placeholder}
        className={`${className} resize-y font-mono text-[13px] ${preview ? 'hidden' : ''}`}
      />
      {preview && (
        <div className="mt-1 min-h-24 rounded-lg bg-white px-4 py-3 text-[10pt] leading-snug text-neutral-800">
          {value.trim() ? <CvMarkdown source={value} /> : <p className="text-neutral-400">Rien à afficher.</p>}
        </div>
      )}
      <p className="mt-1 text-[11px] text-subtle">
        <code>### Sous-titre</code> · <code>- puce</code> (2 espaces devant pour imbriquer) · <code>**gras**</code> ·{' '}
        <code>*italique*</code> · un retour à la ligne est conservé.
      </p>
    </div>
  )
}
