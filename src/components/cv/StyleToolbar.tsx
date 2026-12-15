'use client'

import { useRef, useTransition } from 'react'
import { ACCENTS, FONTS, TEMPLATES, type CvStyle } from '@/lib/cv/format'
import { inputClass } from '@/components/cv/fields'

export function StyleToolbar({ value, action }: { value: CvStyle; action: (fd: FormData) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()
  const submit = () => {
    if (form.current) {
      const fd = new FormData(form.current)
      startTransition(() => action(fd))
    }
  }

  return (
    <form ref={form} onChange={submit} onSubmit={(e) => e.preventDefault()} className={`flex flex-wrap items-end gap-4 ${pending ? 'opacity-60' : ''}`}>
      <label className="text-xs font-medium text-muted">
        Modèle
        <select name="templateId" defaultValue={value.templateId} className={inputClass}>
          {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>
      <label className="text-xs font-medium text-muted">
        Police
        <select name="fontFamily" defaultValue={value.fontFamily} className={inputClass}>
          {FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      </label>
      <fieldset className="text-xs font-medium text-muted">
        <legend>Couleur</legend>
        <div className="flex gap-1.5 mt-2">
          {ACCENTS.map((color) => (
            <label key={color} className="cursor-pointer">
              <input type="radio" name="accentColor" value={color} defaultChecked={value.accentColor === color} className="peer sr-only" />
              <span className="block w-7 h-7 rounded-full border-2 border-transparent peer-checked:border-fg peer-focus-visible:ring-2 ring-accent" style={{ background: color }} />
              <span className="sr-only">{color}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  )
}
