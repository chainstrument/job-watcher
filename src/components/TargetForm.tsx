'use client'

import { startTransition, useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CompanyTarget } from '@/generated/prisma/client'
import { saveTarget } from '@/app/targets/actions'
import { TagInput } from '@/components/TagInput'
import { toDateInput } from '@/lib/application'
import { parseTags, TARGET_PRIORITIES, type TargetPrefill } from '@/lib/target'

const inputClass =
  'mt-1 w-full bg-canvas border border-line rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent'

const buttonClass = 'bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer'

type Props = { target?: CompanyTarget; prefill?: TargetPrefill; allTags: string[]; onDone: () => void }

export function TargetForm({ target, prefill, allTags, onDone }: Props) {
  const [state, action, pending] = useActionState(saveTarget, null)

  // Closing inside the action would unmount the form before the revalidated list is applied, leaving it stale.
  useEffect(() => {
    if (state?.ok) onDone()
  }, [state, onDone])
  const initial = target ?? prefill

  return (
    <form
      // onSubmit rather than action: React resets the fields after an action, which would lose the input on error.
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="bg-panel border border-line rounded-lg p-5 space-y-4"
    >
      <h3 className="font-medium text-fg">{target ? `Modifier ${target.name}` : 'Nouvelle entreprise à postuler'}</h3>
      {target && <input type="hidden" name="id" value={target.id} />}
      {prefill && <input type="hidden" name="fromPrefill" value="1" />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs font-medium text-muted">
          Entreprise *
          <input name="name" required autoFocus defaultValue={initial?.name} placeholder="ex : Acme" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Poste visé
          <input name="position" defaultValue={initial?.position ?? ''} placeholder="ex : Développeur full-stack" className={inputClass} />
        </label>
        <div className="text-xs font-medium text-muted sm:col-span-2">
          Tags
          <TagInput name="tags" initial={target?.tags ?? parseTags(prefill?.tags ?? '')} suggestions={allTags} />
        </div>
        <label className="text-xs font-medium text-muted">
          Priorité
          <select name="priority" defaultValue={target?.priority ?? 'MEDIUM'} className={inputClass}>
            {Object.entries(TARGET_PRIORITIES).map(([value, p]) => (
              <option key={value} value={value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-muted">
          Postuler avant le
          <input name="targetDate" type="date" defaultValue={toDateInput(target?.targetDate)} className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Localisation
          <input name="location" defaultValue={initial?.location ?? ''} placeholder="ex : 12 rue La Fayette, Paris" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Site web
          <input name="website" defaultValue={initial?.website ?? ''} placeholder="ex : acme.fr" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Lien de l&apos;offre
          <input name="offerUrl" defaultValue={initial?.offerUrl ?? ''} placeholder="https://…" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Contact
          <input name="contact" defaultValue={target?.contact ?? ''} placeholder="ex : Marie Dupont, RH" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Notes
          <textarea
            name="note"
            rows={3}
            defaultValue={target?.note ?? ''}
            placeholder="Pourquoi elle t'intéresse, comment l'approcher…"
            className={`${inputClass} resize-y`}
          />
        </label>
      </div>
      {state?.error && <p className="text-sm text-red-300">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Enregistrement…' : target ? 'Enregistrer' : 'Ajouter'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer"
        >
          Annuler
        </button>
      </div>
    </form>
  )
}

export function AddTargetButton({ allTags }: { allTags: string[] }) {
  const [open, setOpen] = useState(false)
  if (open) return <TargetForm allTags={allTags} onDone={() => setOpen(false)} />
  return (
    <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
      + Ajouter une entreprise
    </button>
  )
}

export function PrefilledTargetForm({ prefill, allTags }: { prefill: TargetPrefill; allTags: string[] }) {
  const router = useRouter()
  return <TargetForm prefill={prefill} allTags={allTags} onDone={() => router.replace('/targets')} />
}
