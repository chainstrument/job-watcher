'use client'

import { useActionState, useState } from 'react'
import { addManualCompany } from '@/app/companies/actions'

const inputClass =
  'mt-1 w-full bg-canvas border border-line rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent'

export function AddCompanyForm() {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(addManualCompany, null)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent transition-colors cursor-pointer"
      >
        + Ajouter une entreprise
      </button>
    )
  }

  return (
    <form action={action} className="bg-panel border border-line rounded-lg p-5 space-y-4">
      <h3 className="font-medium text-fg">Nouvelle entreprise</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs font-medium text-muted">
          Nom *
          <input name="name" required autoFocus placeholder="ex : Acme" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Localisation
          <input name="location" placeholder="ex : Lille" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Site web
          <input name="website" placeholder="ex : acme.fr" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Note
          <textarea name="note" rows={2} placeholder="Pourquoi elle t'intéresse, contact…" className={`${inputClass} resize-y`} />
        </label>
      </div>
      {state?.error && <p className="text-sm text-red-300">{state.error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer"
        >
          {pending ? 'Ajout…' : 'Ajouter'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer"
        >
          Annuler
        </button>
      </div>
    </form>
  )
}
