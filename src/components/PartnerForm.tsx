'use client'

import { useActionState, useState } from 'react'
import type { Partner } from '@/generated/prisma/client'
import { savePartner, type PartnerFormState } from '@/app/partners/actions'
import { PARTNER_CATEGORIES } from '@/lib/partner'

const inputClass =
  'mt-1 w-full bg-canvas border border-line rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent'

const buttonClass = 'bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer'

export function PartnerForm({ partner, onDone }: { partner?: Partner; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: PartnerFormState, fd: FormData) => {
    const result = await savePartner(prev, fd)
    if (result?.ok) onDone()
    return result
  }, null)

  return (
    <form action={action} className="bg-panel border border-line rounded-lg p-5 space-y-4">
      <h3 className="font-medium text-fg">{partner ? `Modifier « ${partner.name} »` : 'Nouveau partenaire'}</h3>
      {partner && <input type="hidden" name="id" value={partner.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs font-medium text-muted">
          Nom *
          <input name="name" required autoFocus defaultValue={partner?.name} placeholder="ex : Welcome to the Jungle" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Catégorie
          <select name="category" defaultValue={partner?.category ?? 'JOB_BOARD'} className={inputClass}>
            {Object.entries(PARTNER_CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Site web
          <input name="website" defaultValue={partner?.website ?? ''} placeholder="ex : welcometothejungle.com" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Note
          <textarea
            name="note"
            rows={2}
            defaultValue={partner?.note ?? ''}
            placeholder="API disponible, type d'offres, intérêt…"
            className={`${inputClass} resize-y`}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="lbaSource" defaultChecked={partner?.lbaSource} className="accent-accent" />
          Offres reprises par La bonne alternance
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="lbaRepublisher" defaultChecked={partner?.lbaRepublisher} className="accent-accent" />
          Rediffuse les offres de La bonne alternance
        </label>
      </div>
      {state?.error && <p className="text-sm text-red-300">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Enregistrement…' : partner ? 'Enregistrer' : 'Ajouter'}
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

export function AddPartnerButton() {
  const [open, setOpen] = useState(false)
  if (open) return <PartnerForm onDone={() => setOpen(false)} />
  return (
    <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
      + Ajouter un partenaire
    </button>
  )
}
