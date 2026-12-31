'use client'

import { useActionState, useEffect, useState } from 'react'
import type { Application, CompanyTarget } from '@/generated/prisma/client'
import { saveApplication } from '@/app/applications/actions'
import { APPLICATION_STATUSES, toDateInput } from '@/lib/application'

const inputClass =
  'mt-1 w-full bg-canvas border border-line rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent'

const buttonClass = 'bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer'

type Props = { application?: Application; target?: CompanyTarget; onDone: () => void }

export function ApplicationForm({ application, target, onDone }: Props) {
  const initial = application ?? target
  const [state, action, pending] = useActionState(saveApplication, null)

  // Closing inside the action would unmount the form before the revalidated list is applied, leaving it stale.
  useEffect(() => {
    if (state?.ok) onDone()
  }, [state, onDone])

  return (
    <form action={action} className="bg-panel border border-line rounded-lg p-5 space-y-4">
      <h3 className="font-medium text-fg">
        {application ? `Modifier la candidature chez ${application.company}` : 'Nouvelle candidature'}
      </h3>
      {application && <input type="hidden" name="id" value={application.id} />}
      {target && <input type="hidden" name="targetId" value={target.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs font-medium text-muted">
          Entreprise *
          <input name="company" required autoFocus defaultValue={application?.company ?? target?.name} placeholder="ex : Acme" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Poste *
          <input name="position" required defaultValue={initial?.position ?? ''} placeholder="ex : Développeur full-stack" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Date de candidature *
          <input
            name="appliedAt"
            type="date"
            required
            defaultValue={toDateInput(application?.appliedAt ?? new Date())}
            className={inputClass}
          />
        </label>
        <label className="text-xs font-medium text-muted">
          Statut
          <select name="status" defaultValue={application?.status ?? 'APPLIED'} className={inputClass}>
            {Object.entries(APPLICATION_STATUSES).map(([value, s]) => (
              <option key={value} value={value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-muted">
          Localisation
          <input name="location" defaultValue={initial?.location ?? ''} placeholder="ex : Lille, télétravail" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted">
          Relancer le
          <input name="followUpAt" type="date" defaultValue={toDateInput(application?.followUpAt)} className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Lien de l&apos;offre
          <input name="offerUrl" defaultValue={initial?.offerUrl ?? ''} placeholder="https://…" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Contact
          <input name="contact" defaultValue={initial?.contact ?? ''} placeholder="ex : Marie Dupont, RH — marie@acme.fr" className={inputClass} />
        </label>
        <label className="text-xs font-medium text-muted sm:col-span-2">
          Notes
          <textarea
            name="note"
            rows={3}
            defaultValue={initial?.note ?? ''}
            placeholder="Détails du poste, salaire, étapes, impressions…"
            className={`${inputClass} resize-y`}
          />
        </label>
      </div>
      {state?.error && <p className="text-sm text-red-300">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Enregistrement…' : application ? 'Enregistrer' : 'Ajouter'}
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

export function AddApplicationButton() {
  const [open, setOpen] = useState(false)
  if (open) return <ApplicationForm onDone={() => setOpen(false)} />
  return (
    <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
      + Ajouter une candidature
    </button>
  )
}
